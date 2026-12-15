// Import the SQLite library we installed with npm
const Database = require("better-sqlite3");
// Import Node's path tool for building file paths that work on any system
const path = require("path");
// Import Node's file system tool so we can create folders
const fs = require("fs");

// Use the folder named in DB_DIR if the deployer set it, otherwise use ./db next to this file
const dbDir = process.env.DB_DIR || path.join(__dirname, "db");
// Create that folder if it doesn't exist yet (no error if it does)
fs.mkdirSync(dbDir, { recursive: true });

// Open (or create) the database file inside that folder
const db = new Database(path.join(dbDir, "store.db"));
// Use WAL mode so reads can happen while a write is in progress
db.pragma("journal_mode = WAL");
// Turn on foreign key enforcement (SQLite has it off by default)
db.pragma("foreign_keys = ON");

// Run several SQL statements at once to create the tables
db.exec(`
    -- Table for registered shoppers
  CREATE TABLE IF NOT EXISTS customers (
    -- Unique number that goes up automatically for each customer
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    -- Public display name, required and unique
    username TEXT UNIQUE NOT NULL,
    -- Customer email, required and must be unique
    email TEXT UNIQUE NOT NULL,
    -- Hashed password (never store plain text passwords)
    password_hash TEXT NOT NULL,
    -- When the account was created, filled in automatically
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Table for items the shop sells
  CREATE TABLE IF NOT EXISTS products (
    -- Unique product number, kept the same as the old id in shopItems.js
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    -- Product name, required
    name TEXT NOT NULL,
    -- Group shown above the product name, such as "Real Estate"
    category TEXT,
    -- Longer product description, optional
    description TEXT,
    -- Price stored as whole cents to avoid decimal rounding errors
    price_cents INTEGER NOT NULL,
    -- How many are in stock, defaults to 0
    stock INTEGER NOT NULL DEFAULT 0,
    -- Image path such as /images/tea.svg
    image TEXT,
    -- Short label shown over the image, or empty for none
    badge TEXT
  );

    -- Table for each order placed
  CREATE TABLE IF NOT EXISTS orders (
    -- Unique order number, assigned automatically
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    -- Which customer placed the order
    customer_id INTEGER REFERENCES customers(id),
    -- Order status, such as Placed
    status TEXT NOT NULL DEFAULT 'pending',
    -- Order total in cents
    total_cents INTEGER NOT NULL,
    -- Name of the person receiving the order
    shipping_name TEXT,
    -- Delivery address typed at checkout
    shipping_address TEXT,
    -- When the order was placed, filled in automatically
    created_at TEXT DEFAULT CURRENT_TIMESTAMP
  );

  -- Table for the individual products inside each order
  CREATE TABLE IF NOT EXISTS order_items (
    -- Unique row number, assigned automatically
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    -- Which order this line belongs to
    order_id INTEGER REFERENCES orders(id),
    -- Which product was bought
    product_id INTEGER REFERENCES products(id),
    -- How many of the product were bought
    quantity INTEGER NOT NULL,
    -- Price at purchase time, so later price changes don't alter old orders
    unit_price_cents INTEGER NOT NULL
  );
    -- Table holding each logged-in customer's cart, one row per product
  CREATE TABLE IF NOT EXISTS cart_items (
    -- Which customer owns this cart row (deleted automatically if the customer is deleted)
    customer_id INTEGER NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
    -- Which product is in the cart (deleted automatically if the product is deleted)
    product_id INTEGER NOT NULL REFERENCES products(id) ON DELETE CASCADE,
    -- How many of the product the customer wants
    quantity INTEGER NOT NULL CHECK (quantity > 0),
    -- A customer can have each product only once in their cart
    PRIMARY KEY (customer_id, product_id)
  );   
`);

// Ask SQLite which columns the orders table already has
const orderColumns = db.prepare("PRAGMA table_info(orders)").all().map(column => column.name);
// Add the shipping name column if this is an older database that lacks it
if (!orderColumns.includes("shipping_name")) db.exec("ALTER TABLE orders ADD COLUMN shipping_name TEXT");
// Add the shipping address column if this is an older database that lacks it
if (!orderColumns.includes("shipping_address")) db.exec("ALTER TABLE orders ADD COLUMN shipping_address TEXT");

// Share the database connection with any file that requires this one
module.exports = db;