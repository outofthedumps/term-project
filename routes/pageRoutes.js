// The router matches an incoming address to a controller function that prepares the page.
const express = require("express"); // Load the web framework.
const pages = require("../controllers/pageController"); // Go up one folder to find the page handlers.

const router = express.Router(); // Collect the routes so app.js can register them together.

// A GET request asks to read a page. Express calls the function named after each path.
router.get("/", pages.home); // Show featured products when no path follows the host.
router.get("/home", pages.home); // Give the same home page a second address.
router.get("/about", pages.about); // Explain the parody shop and student project.
router.get("/faq", pages.faq); // Display the expandable questions and answers.
router.get("/cart", pages.cart); // Prepare the cart rows and subtotal.
router.get("/profile", pages.profile); // Show the account overview by default.
router.get("/profile/:section", pages.profile); // Pass the last path segment to the controller as req.params.section.
router.get("/checkout", pages.checkout); // Keep the existing route, whose separate template is currently missing.
router.get("/shop", pages.shop); // Display the full product catalog.
router.get("/login", pages.login); // Display the sign-in form. This route only handles GET.

module.exports = router; // Let app.js attach these routes to the site.
