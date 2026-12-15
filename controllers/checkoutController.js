// Load the database connection from database.js (one folder up from controllers)
const db = require("../database");
// Load the helper that reads and saves the cart in the session or the database
const cartStore = require("../cartStore");

// The most of one product allowed in an order, matching the cart limit
const MAX_PER_ITEM = 10;

// A special error for problems the customer can fix, such as an item selling out
class CheckoutError extends Error {}

// Prepared statement: remove stock only if enough is left (changes = 0 means not enough)
const takeStock = db.prepare("UPDATE products SET stock = stock - ? WHERE id = ? AND stock >= ?");
// Prepared statement: read a product's name and current price from the database
const findProduct = db.prepare("SELECT id, name, price_cents FROM products WHERE id = ?");
// Prepared statement: create the order row
const insertOrder = db.prepare("INSERT INTO orders (customer_id, status, total_cents, shipping_name, shipping_address) VALUES (?, 'Placed', ?, ?, ?)");
// Prepared statement: create one row per product in the order
const insertItem = db.prepare("INSERT INTO order_items (order_id, product_id, quantity, unit_price_cents) VALUES (?, ?, ?, ?)");

// Do the whole purchase as one transaction: if anything throws, every change is undone
const placeOrder = db.transaction((customerId, cart, fullName, address) => {
  // Collect the products and quantities that will go into the order
  const lines = [];
  // Running total of the order in cents
  let total = 0;

  // Go through every product in the session cart
  for (const [rawId, rawQuantity] of Object.entries(cart)) {
    // Convert the saved quantity to a number
    const quantity = Number(rawQuantity);
    // Refuse quantities that are not whole numbers from 1 to the limit
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > MAX_PER_ITEM) {
      throw new CheckoutError("Your cart has an invalid quantity. Please review it.");
    }
    // Look the product up using the price stored in the database, never one from the browser
    const product = findProduct.get(Number(rawId));
    // Stop if the product has been deleted since it was added to the cart
    if (!product) throw new CheckoutError("An item in your cart is no longer sold.");
    // Try to subtract the stock; zero changed rows means there was not enough
    if (takeStock.run(quantity, product.id, quantity).changes === 0) {
      throw new CheckoutError(`Sorry, there is not enough stock of "${product.name}" for the quantity in your cart.`);
    }
    // Remember this line for the order
    lines.push({ product, quantity });
    // Add this line's cost to the total
    total += product.price_cents * quantity;
  }

  // An order with nothing in it makes no sense
  if (lines.length === 0) throw new CheckoutError("Your cart is empty.");

  // Create the order and get its new id
  const orderId = Number(insertOrder.run(customerId, total, fullName, address).lastInsertRowid);
  // Save each line, freezing the price the customer actually paid
  for (const line of lines) {
    // Link the line to the order and record quantity and price
    insertItem.run(orderId, line.product.id, line.quantity, line.product.price_cents);
  }
  // Give the new order number back to the caller
  return orderId;
});

// Handle POST /checkout: validate the form, then place the order
exports.place = (req, res, next) => {
  // Read and clean the submitted name
  const fullName = String(req.body.fullName || "").trim();
  // Read and clean the submitted address
  const address = String(req.body.address || "").trim();
  // A ticked checkbox is submitted as the text "on"
  const accepted = req.body.acceptTerms === "on";

  // Send the visitor back to the cart with a message and what they typed
  const fail = message => {
    // Save the one-time message for the next page
    req.session.flash = { message, values: { fullName, address } };
    // Show the cart page again
    return res.redirect("/cart");
  };

  // Check the name length
  if (fullName.length < 2 || fullName.length > 100) return fail("Enter your full name (2-100 characters).");
  // Check the address length
  if (address.length < 10 || address.length > 500) return fail("Enter your full shipping address (10-500 characters).");
  // The terms box must be ticked
  if (!accepted) return fail("You must accept the Terms of Service.");

  // Declare the order id so it can be used after the try block
  let orderId;
    try {
    // Read the cart from the database, since the customer is logged in
    orderId = placeOrder(res.locals.currentUser.id, cartStore.load(req, res), fullName, address);
  } catch (error) {
    // Problems the customer can fix are shown on the cart page
    if (error instanceof CheckoutError) return fail(error.message);
    // Anything else goes to the error handler in app.js
    return next(error);
  }

  // Empty the saved cart now that the order has been placed
  cartStore.save(req, res, {});
  // Show the confirmation page for the new order
  res.redirect(`/orders/${orderId}`);
};

// Handle GET /orders/:id: show a receipt for one of the logged-in customer's orders
exports.confirmation = (req, res, next) => {
  // Convert the id in the address to a number
  const id = Number.parseInt(req.params.id, 10);
  // Unknown or invalid ids fall through to the 404 page
  if (!Number.isSafeInteger(id)) return next();

  // Fetch the order, but only if it belongs to the person who is logged in
  const order = db.prepare(
    "SELECT id, status, total_cents, created_at, shipping_name, shipping_address FROM orders WHERE id = ? AND customer_id = ?"
  ).get(id, res.locals.currentUser.id);
  // Someone else's order (or a missing one) looks like a missing page
  if (!order) return next();

  // Fetch the products in this order, with the price paid at the time
  const items = db.prepare(`
    SELECT p.name, oi.quantity, oi.unit_price_cents
    FROM order_items oi
    JOIN products p ON p.id = oi.product_id
    WHERE oi.order_id = ?
    ORDER BY oi.id
  `).all(id);

  // One formatter so every price looks the same
  const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });

  // Render the receipt page
  res.render("order-confirmation", {
    // Order details with the total already formatted
    order: { ...order, totalLabel: money.format(order.total_cents / 100) },
    // Each line with its price and line total formatted
    items: items.map(item => ({
      // Product name and quantity
      name: item.name,
      quantity: item.quantity,
      // Price of one unit
      unitPriceLabel: money.format(item.unit_price_cents / 100),
      // Price of all units on this line
      lineTotalLabel: money.format(item.unit_price_cents * item.quantity / 100)
    }))
  });
};