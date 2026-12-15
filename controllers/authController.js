// Load the password hashing library
const bcrypt = require("bcryptjs");
// Load the database connection from database.js (one folder up from controllers)
const db = require("../database");
// Load the helper that moves a guest's cart into the database
const cartStore = require("../cartStore");

// How much work the hash takes; higher is safer but slower (12 is a common choice)
const BCRYPT_ROUNDS = 12;
// A fake hash used so a wrong email takes as long to check as a wrong password
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", BCRYPT_ROUNDS);

// Log a customer in by starting a fresh session that remembers their id
function startSession(req, customerId, done) {
  // Remember the guest cart so it can be merged into the customer's saved cart
  const guestCart = req.session.cart;
  // Replace the old session with a new one (blocks session fixation attacks)
  req.session.regenerate(error => {
    // Pass any failure back to the caller
    if (error) return done(error);
    // Remember who is logged in
    req.session.userId = customerId;
    // Copy anything the guest had in their cart into the saved cart in the database
    cartStore.mergeGuestCart(customerId, guestCart);
    // Write the session to the store before the redirect happens
    req.session.save(done);
  });
}

// Show the sign-up form (GET /register)
exports.showRegister = (req, res) => {
  // Send logged-in visitors to their profile instead
  if (res.locals.currentUser) return res.redirect("/profile");
  // Render the form with no errors and empty fields
  res.render("register", { errors: [], values: {} });
};

// Handle the sign-up form (POST /register)
exports.register = async (req, res, next) => {
  try {
    // Read and clean the submitted fields
    const username = String(req.body.username || "").trim();
    // Emails are stored in lowercase so Bob@x.com and bob@x.com match
    const email = String(req.body.email || "").trim().toLowerCase();
    // Passwords are not trimmed, since spaces may be intentional
    const password = String(req.body.password || "");
    // The repeated password, to catch typos
    const confirm = String(req.body.confirmPassword || "");

    // Collect every problem so they can all be shown at once
    const errors = [];
    // The username must be 3 to 30 letters, numbers, dots, dashes or underscores
    if (!/^[A-Za-z0-9._-]{3,30}$/.test(username)) errors.push("Username must be 3-30 characters: letters, numbers, dots, dashes or underscores.");
    // A simple shape check for the email (the real check is a confirmation email, which we skip)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) errors.push("Enter a valid email address.");
    // Require a reasonable minimum length
    if (password.length < 8) errors.push("Password must be at least 8 characters.");
    // bcrypt only reads the first 72 bytes, so refuse longer passwords
    if (Buffer.byteLength(password) > 72) errors.push("Password must be 72 bytes or fewer.");
    // The two password boxes must match
    if (password !== confirm) errors.push("Passwords do not match.");

    // Only check the database if the fields look valid
    if (errors.length === 0) {
      // See whether the email or username is already taken
      const taken = db.prepare("SELECT 1 FROM customers WHERE email = ? OR username = ?").get(email, username);
      // Tell the visitor if so
      if (taken) errors.push("That email or username is already in use.");
    }

    // If anything went wrong, show the form again with the messages and the typed values
    if (errors.length > 0) {
      // Never send the passwords back to the page
      return res.status(400).render("register", { errors, values: { username, email } });
    }

    // Turn the password into a salted hash (this is slow on purpose)
    const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    // Save the new customer; the ? marks keep the values safe from SQL injection
    const result = db.prepare("INSERT INTO customers (username, email, password_hash) VALUES (?, ?, ?)").run(username, email, hash);

    // Log the new customer in straight away
    startSession(req, result.lastInsertRowid, error => {
      // Pass any session failure to the error handler in app.js
      if (error) return next(error);
      // Send them to their profile
      res.redirect("/profile");
    });
  } catch (error) {
    // If two people registered the same name at the same instant, the database rejects the second
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      // Show the same friendly message as the earlier check
      return res.status(400).render("register", { errors: ["That email or username is already in use."], values: {} });
    }
    // Anything else goes to the error handler in app.js
    next(error);
  }
};

// Handle the sign-in form (POST /login)
exports.login = async (req, res, next) => {
  try {
    // Read and clean the submitted email
    const email = String(req.body.email || "").trim().toLowerCase();
    // Read the password exactly as typed
    const password = String(req.body.password || "");

    // Look the customer up by email
    const customer = db.prepare("SELECT id, password_hash FROM customers WHERE email = ?").get(email);
    // Compare against the real hash, or the dummy hash if the email is unknown
    const matches = await bcrypt.compare(password, customer ? customer.password_hash : DUMMY_HASH);

    // Use one vague message so attackers cannot tell which emails have accounts
    if (!customer || !matches) {
      // Show the login form again with an error and the typed email
      return res.status(401).render("login", { error: "Incorrect email or password.", email });
    }

    // Start a fresh session for this customer
    startSession(req, customer.id, error => {
      // Pass any session failure to the error handler in app.js
      if (error) return next(error);
      // Send them to their profile
      res.redirect("/profile");
    });
  } catch (error) {
    // Anything unexpected goes to the error handler in app.js
    next(error);
  }
};

// Handle the log out button (POST /logout)
exports.logout = (req, res, next) => {
  // Delete the whole session, which also empties the cart
  req.session.destroy(error => {
    // Pass any failure to the error handler in app.js
    if (error) return next(error);
    // Remove the session cookie from the browser
    res.clearCookie("connect.sid");
    // Return to the home page
    res.redirect("/");
  });
};