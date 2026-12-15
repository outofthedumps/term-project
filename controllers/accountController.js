// Load the password hashing library
const bcrypt = require("bcryptjs");
// Load the database connection from database.js (one folder up from controllers)
const db = require("../database");

// How much work the hash takes (same value as in authController.js)
const BCRYPT_ROUNDS = 12;

// Save a one-time message and send the visitor back to a profile panel
function backTo(req, res, path, message, type, values) {
  // Store the message so middleware/flash.js can show it on the next page
  req.session.flash = { message, type, values: values || {} };
  // Show the panel again
  res.redirect(path);
}

// Handle POST /profile/settings: change the username
exports.updateUsername = (req, res, next) => {
  // Read and clean the submitted username
  const username = String(req.body.username || "").trim();
  // Read the logged-in customer saved by middleware/user.js
  const customer = res.locals.currentUser;

  // The username must be 3 to 30 letters, numbers, dots, dashes or underscores
  if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) {
    // Explain the rule and refill the box with what was typed
    return backTo(req, res, "/profile/settings", "Username must be 3-30 characters: letters, numbers, dots, dashes or underscores.", "error", { username });
  }

  try {
    // Check whether anyone else already uses this name
    const taken = db.prepare("SELECT 1 FROM customers WHERE username = ? AND id != ?").get(username, customer.id);
    // Refuse a name that belongs to another account
    if (taken) return backTo(req, res, "/profile/settings", "That username is already taken.", "error", { username });

    // Save the new username; the ? marks keep the values safe from SQL injection
    db.prepare("UPDATE customers SET username = ? WHERE id = ?").run(username, customer.id);
    // Confirm the change to the visitor
    backTo(req, res, "/profile/settings", "Username updated.", "success");
  } catch (error) {
    // Two people choosing the same name at the same instant is rejected by the database
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      // Show the same friendly message as the earlier check
      return backTo(req, res, "/profile/settings", "That username is already taken.", "error", { username });
    }
    // Anything else goes to the error handler in app.js
    next(error);
  }
};

// Handle POST /profile/security: change the password
exports.changePassword = async (req, res, next) => {
  try {
    // Read the three password fields exactly as typed
    const current = String(req.body.currentPassword || "");
    // The new password
    const next1 = String(req.body.newPassword || "");
    // The new password typed a second time
    const confirm = String(req.body.confirmPassword || "");

    // Fetch the stored hash for the logged-in customer
    const row = db.prepare("SELECT password_hash FROM customers WHERE id = ?").get(res.locals.currentUser.id);
    // Check the current password, so a stolen open browser cannot change it silently
    const matches = row ? await bcrypt.compare(current, row.password_hash) : false;
    // Refuse if the current password is wrong
    if (!matches) return backTo(req, res, "/profile/security", "Your current password is incorrect.", "error");

    // Require a reasonable minimum length
    if (next1.length < 8) return backTo(req, res, "/profile/security", "New password must be at least 8 characters.", "error");
    // bcrypt only reads the first 72 bytes, so refuse longer passwords
    if (Buffer.byteLength(next1) > 72) return backTo(req, res, "/profile/security", "New password must be 72 bytes or fewer.", "error");
    // The two new-password boxes must match
    if (next1 !== confirm) return backTo(req, res, "/profile/security", "The new passwords do not match.", "error");
    // Changing to the same password would be pointless
    if (next1 === current) return backTo(req, res, "/profile/security", "Choose a password different from your current one.", "error");

    // Turn the new password into a salted hash
    const hash = await bcrypt.hash(next1, BCRYPT_ROUNDS);
    // Save the new hash for this customer
    db.prepare("UPDATE customers SET password_hash = ? WHERE id = ?").run(hash, res.locals.currentUser.id);

    // Remember who is logged in and what is in the cart before the session is replaced
    const userId = req.session.userId;
    // Keep the cart so the visitor does not lose it
    const cart = req.session.cart;
    // Start a fresh session, which is good practice after a password change
    req.session.regenerate(error => {
      // Pass any failure to the error handler in app.js
      if (error) return next(error);
      // Stay logged in as the same customer
      req.session.userId = userId;
      // Put the cart back if there was one
      if (cart) req.session.cart = cart;
      // Show the success message on the security panel
      backTo(req, res, "/profile/security", "Password updated.", "success");
    });
  } catch (error) {
    // Anything unexpected goes to the error handler in app.js
    next(error);
  }
};