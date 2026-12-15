// Load the database connection from database.js (one folder up from middleware)
const db = require("../database");
// Load the helper that reads the cart from the session or the database
const cartStore = require("../cartStore");

// Export a function that Express will run on every request
module.exports = (req, res, next) => {
  // Read the cart: from the database if logged in, otherwise from the session
  const cart = cartStore.load(req, res);
  // Get the product ids in the cart (object keys are always text)
  const ids = Object.keys(cart);
  // Start with an empty list of cart rows
  let cartItems = [];

  // Only query the database if the cart has something in it
  if (ids.length > 0) {
    // Build "?, ?, ?" with one question mark per id
    const placeholders = ids.map(() => "?").join(", ");
    // Look up each product; the ids are passed separately to prevent SQL injection
    const rows = db.prepare(`
      -- Pick the fields the cart page needs
      SELECT id, name, description, stock,
        -- Convert cents to dollars and call the column "price"
        price_cents / 100.0 AS price,
        -- Rename "image" to "imageUrl" to match the other pages
        image AS imageUrl
      -- Read from the products table
      FROM products
      -- Only the products that are in this cart
      WHERE id IN (${placeholders})
      -- Keep a stable order
      ORDER BY id
    `).all(...ids);

    // Combine each product row with the saved quantity
    cartItems = rows.map(row => ({
      // Keep id, name, description, stock, price and imageUrl
      ...row,
      // Add how many of this product the visitor wants
      quantity: cart[row.id]
    }));
  }

  // Add up the quantities to get the total number of units in the cart
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0);

  // Make the rows available to the cart controller and every template
  res.locals.cartItems = cartItems;
  // Make the count available too, for the navbar badge
  res.locals.cartCount = cartCount;
  // Continue to the next middleware or route
  next();
};