// Load the database connection from database.js
const db = require("./database");
// Load the old hardcoded product list so we can copy it into the database
const items = require("./data/shopItems");

// one reusable statement that inserts a product, or updates it if the id already exists
const upsert = db.prepare(`
  -- Add a new row to the products table
  INSERT INTO products (id, name, category, description, price_cents, stock, image, badge)
  -- The ? marks are filled in safely by the values we pass in later
  VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  -- If a product with this id already exists, update it instead of failing
  ON CONFLICT(id) DO UPDATE SET
    -- Refresh the name
    name = excluded.name,
    -- Refresh the category
    category = excluded.category,
    -- Refresh the description
    description = excluded.description,
    -- Refresh the price
    price_cents = excluded.price_cents,
    -- Refresh the stock count
    stock = excluded.stock,
    -- Refresh the image path
    image = excluded.image,
    -- Refresh the badge label
    badge = excluded.badge
`);

// Wrap all the inserts in one transaction so they either all succeed or none do
const seedAll = db.transaction((list) => {
  // Go through every product from shopItems.js
  for (const item of list) {
    // Run the prepared statement once for this product
    upsert.run(
      // Keep the same id so the home page's featured ids still match
      item.id,
      // Product name
      item.name,
      // Product category
      item.category,
      // Product description
      item.description,
      // Convert dollars to whole cents (rounding avoids 19.99 * 100 = 1998.9999)
      Math.round(item.price * 100),
      // Stock: 0 for the "Out of stock" ballots (id 5), otherwise 10 as a starting value
      item.id === 5 ? 0 : 10,
      // Image path, for example /images/tea.svg
      item.imageUrl,
      // Badge text, or null when the product has no badge
      item.badge
    );
  }
});

// Run the transaction with the full product list
seedAll(items);

// Count the rows now in the table to confirm the seed worked
const count = db.prepare("SELECT COUNT(*) AS total FROM products").get().total;
// Print the result to the terminal
console.log(`Seeded ${count} products.`);