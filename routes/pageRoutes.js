// The router matches an incoming address to a controller function that prepares the page.
const express = require("express"); // Load the web framework.
const pages = require("../controllers/pageController"); // Go up one folder to find the page handlers.
const cart = require("../controllers/cartController"); // Load the cart handlers (add, update, remove).
const auth = require("../controllers/authController"); // Load the sign-up, sign-in and sign-out handlers.
const requireLogin = require("../middleware/requireLogin"); // Load the check that sends logged-out visitors to /login.
const profileData = require("../middleware/profileData"); // Load the step that fills in the logged-in customer's details.
const checkout = require("../controllers/checkoutController"); // Load the checkout handlers (place order, receipt).
const account = require("../controllers/accountController"); // Load the handlers that change username and password.

const router = express.Router(); // Collect the routes so app.js can register them together.

// A GET request asks to read a page. Express calls the function named after each path.
router.get("/", pages.home); // Show featured products when no path follows the host.
router.get("/home", pages.home); // Give the same home page a second address.
router.get("/about", pages.about); // Explain the parody shop and student project.
router.get("/faq", pages.faq); // Display the expandable questions and answers.
router.get("/cart", pages.cart); // Prepare the cart rows and subtotal.
router.get("/profile", requireLogin, profileData, pages.profile); // Require a login, load the account data, then show the overview.
router.get("/profile/:section", requireLogin, profileData, pages.profile); // Same checks for the privacy, security, settings and saved-cards panels.
router.get("/checkout", (req, res) => res.redirect("/cart")); // Checkout lives on the cart page, so send visitors there.
router.get("/orders/:id", requireLogin, checkout.confirmation); // Show a receipt for one of the customer's orders.
router.get("/shop", pages.shop); // Display the full product catalog.
router.get("/login", pages.login); // Display the sign-in form. This route only handles GET.
router.get("/register", auth.showRegister); // Show the sign-up form.

// POST means the visitor is changing something, so these are used by forms, not links.
router.post("/cart/add", cart.add); // Add one unit of a product to the cart.
router.post("/cart/update", cart.update); // Set the quantity of a product in the cart.
router.post("/cart/remove", cart.remove); // Remove a product from the cart.
router.post("/register", auth.register); // Create an account from the submitted form.
router.post("/login", auth.login); // Check the email and password and log the visitor in.
router.post("/logout", auth.logout); // End the session; POST so a stray link cannot log someone out.
router.post("/checkout", requireLogin, checkout.place); // Place the order (logged-in customers only).
router.post("/profile/settings", requireLogin, account.updateUsername); // Save a new username (logged-in customers only).
router.post("/profile/security", requireLogin, account.changePassword); // Save a new password (logged-in customers only).

module.exports = router; // Let app.js attach these routes to the site.