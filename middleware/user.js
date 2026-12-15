// Load the database connection from database.js (one folder up from middleware)
const db = require("../database");

// Export a function that Express runs on every request
module.exports = (req, res, next) => {
  // Start by assuming nobody is logged in
  res.locals.currentUser = null;

  // Only look in the database if this session has a logged-in id
  if (req.session.userId) {
    // Fetch the public details for that customer
    const customer = db.prepare("SELECT id, username, email, created_at FROM customers WHERE id = ?").get(req.session.userId);
    // If the customer exists, share them with every template
    if (customer) {
      // Templates can now use currentUser.username
      res.locals.currentUser = customer;
    } else {
      // The account no longer exists, so forget the stale id
      delete req.session.userId;
    }
  }

  // Continue to the next middleware or route
  next();
};