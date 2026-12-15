// Load the database connection from database.js (one folder up from controllers)
const db = require("../database");
// Load the helper that reads and saves the cart in the session or the database
const cartStore = require("../cartStore");

// The most of one product a visitor can hold in their cart
const MAX_PER_ITEM = 10;

// Find the product for an id from a form, or return null if the id is invalid
function findProduct(rawId) {
  // Convert the text from the form into a whole number
  const id = Number.parseInt(rawId, 10);
  // Reject anything that is not a real whole number
  if (!Number.isSafeInteger(id)) return null;
  // Look up the product's id and stock, or null if it does not exist
  return db.prepare("SELECT id, stock FROM products WHERE id = ?").get(id) || null;
}

// Send the visitor back to the page they came from, or to the cart if unknown
function goBack(req, res) {
  // Use the Referer header (the previous page) when the browser sent one
  res.redirect(req.get("Referer") || "/cart");
}

// Handle POST /cart/add: put one more of a product in the cart
exports.add = (req, res) => {
  // Look up the product named in the form
  const product = findProduct(req.body.productId);
  // If there is no such product, stop with a 404 error
  if (!product) return res.status(404).send("Product not found.");

  // Read the cart from the database (logged in) or the session (guest)
  const cart = cartStore.load(req, res);
  // Work out the new quantity: one more than before
  const wanted = (cart[product.id] || 0) + 1;
  // Never exceed the stock in the database or the per-item limit
  const allowed = Math.min(wanted, product.stock, MAX_PER_ITEM);

  // If at least one unit is allowed, save it in the cart
  if (allowed >= 1) {
    // Store the new quantity under this product's id
    cart[product.id] = allowed;
  }

  // Save the cart to the database (logged in) or the session (guest)
  cartStore.save(req, res, cart);
  // Return the visitor to the page they were on
  goBack(req, res);
};

// Handle POST /cart/update: set an exact quantity for a product
exports.update = (req, res) => {
  // Look up the product named in the form
  const product = findProduct(req.body.productId);
  // If there is no such product, stop with a 404 error
  if (!product) return res.status(404).send("Product not found.");

  // Read the cart from the database (logged in) or the session (guest)
  const cart = cartStore.load(req, res);
  // Convert the requested quantity from text to a whole number
  const requested = Number.parseInt(req.body.quantity, 10);

  // If the number is invalid or below 1, remove the product from the cart
  if (!Number.isSafeInteger(requested) || requested < 1) {
    // Delete this product's entry
    delete cart[product.id];
  } else {
    // Otherwise save the quantity, capped by stock and the per-item limit
    cart[product.id] = Math.min(requested, product.stock, MAX_PER_ITEM);
  }

  // Save the cart to the database (logged in) or the session (guest)
  cartStore.save(req, res, cart);
  // Show the updated cart page
  res.redirect("/cart");
};

// Handle POST /cart/remove: take a product out of the cart completely
exports.remove = (req, res) => {
  // Read the cart from the database (logged in) or the session (guest)
  const cart = cartStore.load(req, res);
  // Delete the product id sent by the form (no database lookup needed)
  delete cart[String(req.body.productId)];
  // Save the cart to the database (logged in) or the session (guest)
  cartStore.save(req, res, cart);
  // Show the updated cart page
  res.redirect("/cart");
};