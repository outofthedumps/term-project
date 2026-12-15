// Load the database connection from database.js (one folder up from middleware)
const db = require("../database");

// Export a function that Express runs before the profile controller
module.exports = (req, res, next) => {
  // Read the logged-in customer that middleware/user.js saved
  const customer = res.locals.currentUser;

  // Turn SQLite's UTC time ("2026-12-14 10:30:00") into a proper UTC timestamp
  const toIso = value => (value ? value.replace(" ", "T") + "Z" : null);

  // Fetch this customer's three newest orders
  const orderRows = db.prepare(
    "SELECT id, status, total_cents, created_at FROM orders WHERE customer_id = ? ORDER BY created_at DESC, id DESC LIMIT 3"
  ).all(customer.id);

  // Prepare the query that lists the products inside one order
  const itemsFor = db.prepare(
    "SELECT p.name, oi.quantity FROM order_items oi JOIN products p ON p.id = oi.product_id WHERE oi.order_id = ? ORDER BY oi.id"
  );

  // Build the order objects in the shape exports.profile expects
  const orders = orderRows.map(row => ({
    // Heading shown for the order
    number: `Order #${row.id}`,
    // When it was placed
    placedAt: toIso(row.created_at),
    // Products and quantities in the order
    items: itemsFor.all(row.id),
    // Status label such as Placed
    status: row.status,
    // Total in dollars (the controller formats it)
    total: row.total_cents / 100
  }));

  // Build the object that exports.profile in pageController.js reads
  res.locals.profileData = {
    // Account details shown in the header
    user: { username: customer.username, joinedAt: toIso(customer.created_at) },
    // The real orders from the database
    orders,
    // Reuse the cart rows that middleware/cart.js already loaded for this visitor
    cartItems: res.locals.cartItems,
    // Saved cards are not built yet
    savedCards: []
  };

  // Continue to the profile controller
  next();
};