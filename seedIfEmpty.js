// Load the database connection from database.js
const db = require("./database");
// Count how many products are already stored
const count = db.prepare("SELECT COUNT(*) AS n FROM products").get().n;
// Only load the starting products when the table is empty, so restarts never reset stock
if (count === 0) require("./seed");