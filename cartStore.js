// Load the database connection from database.js
const db = require("./database");

// The most of one product a visitor can hold in their cart
const MAX_PER_ITEM = 10;

// Read the current visitor's cart as an object like { productId: quantity }
function load(req, res) {
  // A logged-in customer's cart comes from the database
  if (res.locals.currentUser) {
    // Fetch every cart row that belongs to this customer
    const rows = db.prepare("SELECT product_id, quantity FROM cart_items WHERE customer_id = ?").all(res.locals.currentUser.id);
    // Start with an empty cart object
    const cart = {};
    // Copy each row into the object
    for (const row of rows) cart[row.product_id] = row.quantity;
    // Hand the cart back
    return cart;
  }
  // A guest's cart comes from the session, or is empty
  return req.session.cart || {};
}

// Prepared statement: remove all of one customer's cart rows
const clearRows = db.prepare("DELETE FROM cart_items WHERE customer_id = ?");
// Prepared statement: add one cart row
const insertRow = db.prepare("INSERT INTO cart_items (customer_id, product_id, quantity) VALUES (?, ?, ?)");

// Replace a customer's saved cart in one transaction so it is never half-written
const replaceRows = db.transaction((customerId, cart) => {
  // Remove the old rows
  clearRows.run(customerId);
  // Add a row for every product in the new cart
  for (const [productId, quantity] of Object.entries(cart)) {
    // Save the row (the ? marks keep the values safe from SQL injection)
    insertRow.run(customerId, Number(productId), Number(quantity));
  }
});

// Save the current visitor's cart
function save(req, res, cart) {
  // A logged-in customer's cart is written to the database
  if (res.locals.currentUser) {
    // Replace their saved rows with the new cart
    replaceRows(res.locals.currentUser.id, cart);
  } else {
    // A guest's cart is kept in the session
    req.session.cart = cart;
  }
}

// Prepared statement: check that a product still exists
const productExists = db.prepare("SELECT 1 FROM products WHERE id = ?");
// Prepared statement: add to a saved row, or create it, never going above the limit
const upsertRow = db.prepare(`
  INSERT INTO cart_items (customer_id, product_id, quantity) VALUES (?, ?, ?)
  ON CONFLICT(customer_id, product_id)
  DO UPDATE SET quantity = MIN(quantity + excluded.quantity, ?)
`);

// Copy a guest's session cart into a customer's saved cart when they log in
const mergeGuestCart = db.transaction((customerId, guestCart) => {
  // Go through each product the guest had
  for (const [productId, quantity] of Object.entries(guestCart || {})) {
    // Skip products that no longer exist
    if (!productExists.get(Number(productId))) continue;
    // Add the guest's quantity to what the customer already had
    upsertRow.run(customerId, Number(productId), Math.min(Number(quantity), MAX_PER_ITEM), MAX_PER_ITEM);
  }
});

// Share these functions with the rest of the app
module.exports = { load, save, mergeGuestCart };