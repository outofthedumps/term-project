const express = require("express");
const path = require("node:path");
const pageRoutes = require("./routes/pageRoutes");

function createApp() {
  const app = express();
  const publicDirectory = path.resolve(__dirname, "public");

  // Express renders the Pug source directly; no generated HTML files are needed.
  app.set("views", path.join(__dirname, "views"));
  app.set("view engine", "pug");

  // Only assets are public. Pug source and package files are not served.
  app.use("/css", express.static(path.join(publicDirectory, "css")));
  app.use("/images", express.static(path.join(publicDirectory, "images")));
  app.use("/", pageRoutes);

  function sendErrorPage(res, status, title, message) {
    res.status(status).type("html").send(`<!DOCTYPE html>
<html lang="en">
  <head><meta charset="UTF-8"><title>${title} | History Showroom</title></head>
  <body>
    <h1>${title}</h1>
    <p>${message}</p>
    <p><a href="/">Return to the home page</a></p>
  </body>
</html>`);
  }

  app.use((req, res) => {
    sendErrorPage(res, 404, "Page not found", "That page does not exist.");
  });

  app.use((error, req, res, next) => {
    console.error(error);
    if (res.headersSent) return next(error);

    const message = "Please try again in a moment.";
    sendErrorPage(res, 500, "Unable to display this page", message);
  });

  return app;
}

module.exports = createApp;
