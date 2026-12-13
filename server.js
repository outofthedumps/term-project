const createApp = require("./app");

const port = Number(process.env.PORT || 3000);
const host = process.env.HOST || "127.0.0.1";

if (!Number.isInteger(port) || port < 0 || port > 65535) {
  throw new Error("PORT must be a whole number between 0 and 65535.");
}

const app = createApp();

const server = app.listen(port, host, (error) => {
  if (error) return;

  console.log(
    `History Showroom: http://${host}:${server.address().port}`
  );
});

server.on("error", (error) => {
  console.error(
    error.code === "EADDRINUSE"
      ? `Port ${port} is already in use. Stop the other server or choose another PORT.`
      : error.message
  );

  process.exitCode = 1;
});

let shuttingDown = false;

function shutdown() {
  if (shuttingDown) return;

  shuttingDown = true;

  server.close(() => process.exit(0));

  setTimeout(() => process.exit(0), 1500).unref();
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
