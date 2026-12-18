// Start the HTTP server. app.js builds the site, and this file connects it to a port.
const createApp = require("./app"); // Load the function that sets up Express.

// Allow a developer or hosting service to choose where the site listens.
const port = Number(process.env.PORT || 3000); // Convert the port setting to a number, defaulting to 3000.
// Listen on all addresses when running in production, otherwise only on this computer
const host = process.env.HOST || (process.env.NODE_ENV === "production" ? "0.0.0.0" : "127.0.0.1");

// Port 0 asks the operating system to choose a free port, which is useful for tests.
if (!Number.isInteger(port) || port < 0 || port > 65535) { // Reject fractions and out-of-range ports.
  throw new Error("PORT must be a whole number between 0 and 65535."); // Stop before opening a connection.
} // End the port check.

const app = createApp(); // Prepare the templates, static files and page routes.

// Begin listening and print the address only after the server starts.
const server = app.listen(port, host, (error) => { // Save the server so we can close it later.
  if (error) return; // Leave startup failures to the error handler below.

  console.log( // Write a clickable address to the terminal.
    `History Showroom: http://${host}:${server.address().port}` // Read the actual port, even if PORT was 0.
  ); // Finish printing the address.
}); // End the startup callback.

// Explain a common startup failure and report any other error in its own words.
server.on("error", (error) => { // Listen for errors from the HTTP server.
  console.error( // Send the explanation to the terminal's error output.
    error.code === "EADDRINUSE" // Is another program already listening here?
      ? `Port ${port} is already in use. Stop the other server or choose another PORT.` // Suggest a fix.
      : error.message // Otherwise show the error supplied by Node.
  ); // Finish writing the error.

  process.exitCode = 1; // Tell the program that started Node that it failed.
}); // End the server error handler.

let shuttingDown = false; // Remember whether a shutdown has already begun.

// Give open requests a chance to finish when a student stops or restarts the server.
function shutdown() { // Both stop signals below use this function.
  if (shuttingDown) return; // Ignore a second stop request during cleanup.

  shuttingDown = true; // Mark the shutdown as in progress.

  server.close(() => process.exit(0)); // Stop taking requests and exit once connections close.

  setTimeout(() => process.exit(0), 1500).unref(); // Allow 1.5 seconds at most, without keeping Node alive.
} // End the shared cleanup routine.

process.once("SIGINT", shutdown); // Handle the first Ctrl+C in the terminal.
process.once("SIGTERM", shutdown); // Handle a stop from nodemon or the host.
