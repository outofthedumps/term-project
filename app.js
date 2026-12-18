// Assemble the site in one place so a test can build it without starting server.js.
const express = require("express"); // Load the library that handles web requests.
const path = require("node:path"); // Build file paths that work across operating systems.
const pageRoutes = require("./routes/pageRoutes"); // Load the list of URLs and their handlers.
const db = require("./database"); // Load database.js so the database file and tables are created when the server starts
const session = require("express-session"); // Load the library that gives each visitor a session cookie.

function createApp() { // Build a new copy of the Express application.
  const app = express(); // Create the application that receives requests.
  const publicDirectory = path.resolve(__dirname, "public"); // Locate assets beside this file, regardless of the working directory.

  // A controller can now call res.render("home") to turn views/home.pug into HTML.
  app.set("views", path.join(__dirname, "views")); // Look for templates in the root views folder.
  app.set("view engine", "pug"); // Use Pug to fill those templates with the controller's data.

  // Check the two public asset folders first, then try the page routes in order.
  app.use("/css", express.static(path.join(publicDirectory, "css"))); // Map stylesheet URLs to public/css.
  app.use("/images", express.static(path.join(publicDirectory, "images"))); // Map picture URLs to public/images.
   // Read data from submitted HTML forms so the cart handlers can use req.body.
  app.use(express.urlencoded({ extended: true }));

  // Give each visitor a session, stored in server memory while the server runs.
    // Give each visitor a session, stored in server memory while the server runs.
  app.use(session({
    // Secret used to sign the cookie; the host sets SESSION_SECRET.
    secret: process.env.SESSION_SECRET || "dev-only-secret-change-me",
    // Don't re-save a session that nothing changed.
    resave: false,
    // Don't create a session until something (like a cart) is saved in it.
    saveUninitialized: false,
    // Hide the cookie from page scripts, block cross-site sends, and require HTTPS in production.
    cookie: { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production" }
  }));

    // Fill res.locals.currentUser from the session on every page.
  app.use(require("./middleware/user"));

  // Make one-time messages (such as checkout errors) available to every page.
  app.use(require("./middleware/flash"));

  // Fill res.locals.cartItems and cartCount from the database or session on every page.
  app.use(require("./middleware/cart"));

  // Let the router handle page requests such as /shop and the cart forms.
  app.use("/", pageRoutes);

  // Build a fallback page directly so an error in a Pug file cannot block the error message.
  function sendErrorPage(res, status, title, message) { // Accept a response, HTTP code and two short messages.
    // The lines inside the backticks go to the browser as written.
    // The first line sets the HTTP status, sends HTML and declares the document type.
    // The html tag identifies English as the page language.
    // The head selects UTF-8 and puts the error title and site name in the browser tab.
    // The body starts the visible part of the page.
    // The heading repeats the error title on the page.
    // The first paragraph explains what happened.
    // The second paragraph links back to the home page.
    // The last two tags close the visible content and the document, and the send call returns.
    res.status(status).type("html").send(`<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>${title} | History Showroom</title></head>
  <body>
    <h1>${title}</h1>
    <p>${message}</p>
    <p><a href="/">Return to the home page</a></p>

  </body>
</html>`);
  } // End the fallback page builder.

  // Reaching this point without a response means no page or asset matched.
  app.use((req, res) => { // Catch requests that passed through all the routes above.
    sendErrorPage(res, 404, "Page not found", "That page does not exist."); // Tell the visitor the URL is unknown.
  }); // End the missing-page handler.

  // Express recognizes an error handler by its four parameters, including next.
  app.use((error, req, res, next) => { // Receive failures from earlier handlers, including template errors.
    console.error(error); // Keep the full details in the server terminal.
    if (res.headersSent) return next(error); // Pass the error along if the response has already started.

    const message = "Please try again in a moment."; // Give visitors a short explanation.
    sendErrorPage(res, 500, "Unable to display this page", message); // Send a server error page.
  }); // End the error handler.

  return app; // Give the configured application back to the caller.
} // End application setup.

module.exports = createApp; // Make the setup function available to server.js.
