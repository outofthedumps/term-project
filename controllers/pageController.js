// Load the database connection from database.js
const db = require("../database");

// SQL that selects products and renames columns to match what the Pug templates expect
const productSelect = `
  -- Pick the columns the templates use
    SELECT id, name, category, description, stock,
    -- Convert cents back to dollars and call the column "price"
    price_cents / 100.0 AS price,
    -- Rename "image" to "imageUrl" for the templates
    image AS imageUrl,
    -- Keep the badge label as is
    badge
  -- Read from the products table
  FROM products
`;
// A route calls one of these functions for each page request.
// req holds the request. res prepares the reply. res.render fills a Pug view with data.

// Home page. Look up the three featured products in the same catalog that powers /shop.
// Home page. Look up the three featured products in the database.
exports.home = (req, res) => { // Make the home handler available to the router.
  const featuredIds = [7, 9, 20]; // Choose the tea, the Area 51 tour and the ransom money, in that order.

  const placeholders = featuredIds.map(() => "?").join(", "); // Build "?, ?, ?" with one mark per id.

  // Ask the database for just those products. The ids are passed separately to stop SQL injection.
  const rows = db.prepare(`${productSelect} WHERE id IN (${placeholders})`).all(...featuredIds);

  // Build a new list in display order, since the database may return rows in any order.
  const featuredItems = featuredIds // Start with the selected IDs.
    .map(id => rows.find(item => item.id === id)) // Find the matching row for each ID.
    .filter(Boolean) // Skip IDs that have no matching product.
    .map(item => ({ ...item, badge: "Featured" })); // Copy each product and label the copy for the home page.

  res.render("home", { featuredItems }); // Give home.pug the list it loops over to draw cards.
}; // Finish the home request.
// The About page contains its own text, so the template needs no extra data.
exports.about = (req, res) => { // Expose the handler for /about.
  res.render("about"); // Render views/about.pug inside the shared layout.
}; // Finish the About request.

// The FAQ page uses HTML details elements to open each answer in the browser.
exports.faq = (req, res) => { // Expose the handler for /faq.
  res.render("faq"); // Render views/faq.pug with the questions and answers.
}; // Finish the FAQ request.

// Cart page. Read the items available for this request and prepare the numbers shown at checkout.
exports.cart = (req, res) => { // Expose the handler for /cart.
  const cartItems = res.locals.cartItems || []; // Use this request’s cart, or an empty list if none was supplied.

  // Set up one formatter so the line totals and subtotal use the same currency and punctuation.
  const money = new Intl.NumberFormat("en-US", { // Use US formatting conventions.
    style: "currency", // Include the currency symbol and standard decimal places.
    currency: "USD" // Use US dollars.
  }); // Finish configuring the formatter.

  // Make a display copy of every row. Keep a number for adding and a label for reading.
  const items = cartItems.map(item => { // Transform each original cart entry into a display row.
    const quantity = Number(item.quantity); // Convert a count such as "2" to the number 2.
    const price = Number(item.price); // Convert the unit price to a number for multiplication.

    return { // Return a new object for this row.
      ...item, // Keep the original name, image and other fields.
      lineTotal: quantity * price, // Store the cost of all units in this row.
      lineTotalLabel: money.format(quantity * price) // Format the cost for the price column.
    }; // Finish this row.
  }); // Collect all the rows in items.

  // Count units across rows. Two copies of one relic count as two items.
  const cartCount = items.reduce( // Combine the quantities into one count.
    (total, item) => total + Number(item.quantity), // Add this row’s quantity to the running count.
    0 // Start at zero, also the count for an empty cart.
  ); // Finish counting units.

  // Add the numeric line totals before formatting the result as a dollar amount.
  const subtotal = items.reduce( // Combine row costs into one dollar amount.
    (total, item) => total + item.lineTotal, // Add the current row’s cost to the running total.
    0 // An empty cart starts and ends at zero dollars.
  ); // Finish calculating the subtotal.

  // Send the rows and totals together so the list and checkout summary agree.
  res.render("cart", { // Render views/cart.pug with the following values.
    cartItems: items, // Give the template the prepared rows under the name cartItems.
    cartCount, // Share the unit count with the cart and navbar.
    subtotalLabel: money.format(subtotal) // Format the subtotal for the checkout summary.
  }); // Finish sending the cart page.
}; // End the cart handler.

// Profile pages. One handler prepares the overview and the four account panels.
exports.profile = (req, res, next) => { // Accept the request, response and a way to pass control onward.
  // Translate known section names into template paths. Only entries in this list can select a file.
  const templates = { // Start the lookup table of permitted profile sections.
    overview: "profile", // Use views/profile.pug for the overview.
    privacy: "profile/privacy", // Map the privacy address to the privacy panel.
    security: "profile/security", // Map the security address to the security panel.
    settings: "profile/settings", // Map the settings address to the edit form.
    "saved-cards": "profile/saved-cards" // Quote the key because the address contains a hyphen.
  }; // Finish the section lookup table.

  const activeProfileSection = req.params.section || "overview"; // Default to the overview when the URL ends at /profile.

  // Pass unknown sections to the next handler, which normally returns the site’s 404 page.
  if (!Object.hasOwn(templates, activeProfileSection)) { // Check for an entry defined directly in the table.
    return next(); // Stop this handler and let Express continue looking for a match.
  } // End the unknown-section check.

  // Account data may be absent. Empty objects let the templates display their built-in placeholders.
  const data = res.locals.profileData || {}; // Read profile details saved for this request, if supplied.
  const user = data.user || {}; // Use an empty user when there is no account record.

  // Clean a list before reading its entries, so missing data does not break the whole profile.
  const records = value => // Define a reusable list cleaner.
    Array.isArray(value) // Check that the input can be processed as an array.
      ? value.filter(record => record && typeof record === "object") // Keep non-null objects and discard primitive values.
      : []; // Treat anything other than an array as an empty list.

  // Trim user-facing text and substitute a default for blank or missing strings.
  const text = (value, fallback = "") => // Use an empty string unless the caller supplies another fallback.
    typeof value === "string" && value.trim() // Require text with at least one non-space character.
      ? value.trim() // Remove spaces from both ends of the text.
      : fallback; // Use the caller’s default if the check fails.

  // Accept only usable amounts. A missing price and an actual price of zero need different labels.
  const amount = value => // Define a reusable price check.
    typeof value === "number" && // Reject text and other non-numeric types.
    Number.isFinite(value) && // Exclude infinity and invalid numbers.
    value >= 0 // Allow zero, but reject negative amounts.
      ? value // Keep the original number when all three checks pass.
      : null; // Mark an unusable amount as missing.

  // A quantity has to represent a positive, whole number of units.
  const quantity = value => // Define the check used for item counts.
    Number.isSafeInteger(value) && value > 0 // Require a positive integer JavaScript can store exactly.
      ? value // Keep the valid quantity.
      : null; // Mark an invalid count as missing.

  // Set up dollar formatting once for orders, cart entries and the subtotal.
  const currency = new Intl.NumberFormat("en-US", { // Apply US number formatting.
    style: "currency", // Include currency notation.
    currency: "USD" // Choose US dollars.
  }); // Finish configuring the profile formatter.

  // Turn a price into the short label the template will print.
  const money = value => // Define the price-to-text helper.
    amount(value) === null // Check whether the amount failed validation.
      ? "Unavailable" // Explain why there is no price to show.
      : currency.format(value); // Otherwise print the amount in dollars and cents.

  // Use the same date format for account creation and purchases, even on servers in different time zones.
  const dateFormatter = new Intl.DateTimeFormat("en-US", { // Start a formatter for US-style dates.
    month: "short", // Abbreviate the month, for example Jan.
    day: "numeric", // Show the numeric day of the month.
    year: "numeric", // Include the full year.
    timeZone: "UTC" // Use UTC so the server’s local zone does not shift the day.
  }); // Finish setting up date labels.

  // Prepare two versions of a date, one for the HTML time tag and another for the reader.
  const date = value => { // Accept one date from an account or order.
    if ( // Test for inputs that cannot supply a date.
      !(value instanceof Date) && // Check whether the input is outside the Date type.
      (typeof value !== "string" || !value.trim()) // Check for a non-string value or an empty string.
    ) { // Reject the value if both checks hold.
      return null; // Signal that the template should omit this date.
    } // End the early input check.

    // Check the parsed date before formatting it, since an invalid date cannot be converted to ISO text.
    const parsed = new Date(value); // Convert the supplied value into a JavaScript date.

    return Number.isNaN(parsed.getTime()) // A failed conversion produces an invalid numeric timestamp.
      ? null // Return no date if parsing failed.
      : { // Otherwise build both forms of the date.
          iso: parsed.toISOString(), // Supply a standard timestamp for the datetime attribute.
          label: dateFormatter.format(parsed) // Format the date visitors will actually read.
        }; // Finish the two-part date result.
  }; // End the date helper.

  // Read the account identity and fall back to the supplied illustration when a photo is missing.
  const username = text(user.username); // Clean the account name.
  const avatarUrl = text(user.avatarUrl); // Clean the optional photo address.

  // Group the visible profile details and a description of the chosen image.
  const profileUser = { // Start the identity object shared by all account pages.
    username, // Pass along the cleaned name.
    avatarUrl: avatarUrl || "/images/profile-placeholder.png", // Use the default image if the URL is empty.
    avatarAlt: avatarUrl // Choose an image description based on which picture is shown.
      ? `${username || "User"}'s profile picture.` // Describe a user photo with the name when available.
      : "Default avatar: a colonial figure hiding behind a paper bag.", // Describe the fallback drawing for screen readers.
    joinedAt: date(user.joinedAt) // Prepare the account’s join date, if known.
  }; // Finish the identity object.

  // Build the order history. Clean each purchase before sorting so invalid dates can go last.
  const recentOrders = records(data.orders) // Start from usable order records.
    .map(order => ({ // Turn each order into a display object.
      number: Number.isSafeInteger(order.number) // Check if the purchase number is a safe integer.
        ? String(order.number) // Convert a numeric order number to text.
        : text(order.number, "Purchase"), // Keep a text ID or use a generic heading.

      placedAt: date(order.placedAt), // Prepare the purchase date for sorting and display.

      // Prepare the nested list of products bought in this order.
      items: records(order.items).map(item => ({ // Clean the product list and process each purchase line.
        name: text(item.name, "Item"), // Label unnamed products as Item.
        quantity: quantity(item.quantity) // Keep only a usable unit count.
      })), // Finish the product list for this purchase.

      status: text(order.status) || null, // Leave out the status badge if its text is empty.
      totalLabel: money(order.total) // Format the order total for the footer.
    })) // Finish building the order objects.

    // Compare two purchase times at a time to put the most recent purchases first.
    .sort((a, b) => { // Compare a pair of orders to choose their sequence.
      const first = a.placedAt // Check for a date on the first order.
        ? Date.parse(a.placedAt.iso) // Read its timestamp in milliseconds.
        : -Infinity; // Rank an undated order behind any dated one.

      const second = b.placedAt // Check the other order for a date.
        ? Date.parse(b.placedAt.iso) // Read the second timestamp in the same units.
        : -Infinity; // Apply the same fallback for a missing date.

      return second - first; // Put the newer order first.
    }) // Finish sorting the list.
    .slice(0, 3); // Show at most the three newest orders.

  // Prepare the profile cart. Keep incomplete rows visible without assigning them a made-up cost.
  const cart = records(data.cartItems).map(item => { // Clean the cart and process each product row.
    const price = amount(item.price); // Validate the cost of one unit.
    const count = quantity(item.quantity); // Validate how many units are in the cart.

    return { // Return a display record for this line.
      id: // Decide which identifier can be kept.
        typeof item.id === "string" || // Accept an ID stored as text.
        Number.isSafeInteger(item.id) // Also allow a precisely stored integer ID.
          ? item.id // Keep a supported ID without converting it.
          : null, // Store a missing ID if the type is unsupported.

      name: text(item.name, "Item"), // Supply a readable product name even when the name is blank.
      quantity: count, // Use the validated number of units.
      price, // Keep the unit price for later formatting.

      // Multiply in cents to limit rounding errors, then convert the result back to dollars.
      lineTotal: // Determine the full cost of this product row.
        price !== null && count !== null // Require both a price and a quantity.
          ? Math.round(price * 100) * count / 100 // Round one unit to cents, multiply by count and convert to dollars.
          : null // Mark the cost unknown if either value is missing.
    }; // Finish this cart record.
  }); // Collect the processed records in cart.

  // Show a subtotal only if every row has a known cost.
  const cartSubtotal = cart.some(item => item.lineTotal === null) // Look for any row with an unknown cost.
    ? null // Leave the subtotal unknown if a row is incomplete.
    : cart.reduce((sum, item) => sum + item.lineTotal, 0); // Otherwise add all row costs, starting at zero.

  // Replace the raw amounts with the labels used by the profile template.
  const cartItems = cart.map(({ price, lineTotal, ...item }) => ({ // Separate the two raw prices from the other fields.
    ...item, // Copy the remaining fields into the display row.
    unitPriceLabel: money(price), // Format the cost of one unit.
    lineTotalLabel: money(lineTotal) // Format the cost of the whole row.
  })); // Finish preparing the visible rows.

  // Count the valid units for the profile and navigation bar.
  const cartCount = cart.reduce( // Combine the unit counts across the cart.
    (sum, item) => sum + (item.quantity || 0), // Add each known count, treating a missing count as zero.
    0 // Begin with zero units.
  ); // Finish counting the cart contents.

  // Only prepare card summaries. The view receives a brand, the last four digits and an expiration label.
  const savedCards = records(data.savedCards) // Start with usable saved-card records.
    .filter(card => // Check each card before displaying it.
      typeof card.last4 === "string" && // Require text so leading zeros can be preserved.
      /^\d{4}$/.test(card.last4) // Accept exactly four digits.
    ) // Finish filtering card entries.
    .map(card => { // Prepare a summary for each remaining card.

      // Check the shape of the date. This test does not determine whether the card has expired.
      const validExpiry = // Combine the month and year checks into one result.
        Number.isInteger(card.expiryMonth) && // Require a whole month number.
        card.expiryMonth >= 1 && // January is the first possible month.
        card.expiryMonth <= 12 && // December is the last possible month.
        Number.isInteger(card.expiryYear) && // Require a whole year number.
        card.expiryYear >= 1000 && // Require at least four digits for the year.
        card.expiryYear <= 9999; // Allow no more than four digits.

      // Build a small object with just the fields shown in the saved-cards panel.
      return { // Start the summary for this card.
        brand: text(card.brand, "Card"), // Use the brand when known, or the label Card.
        last4: card.last4, // Keep just the four validated ending digits.

        expiryLabel: validExpiry // Choose how to display the expiration.
          ? `${String(card.expiryMonth).padStart(2, "0")}/${card.expiryYear}` // Pad a single-digit month with a zero and append the year.
          : "Unavailable" // Show a fallback when the date is incomplete or malformed.
      }; // Finish the card summary.
    }); // Collect all the card summaries.

  // Render the selected template with the fields used by both the profile and the shared layout.
  res.render(templates[activeProfileSection], { // Look up the approved view and give it the following fields.
    activeProfileSection, // Tell the sidebar which link is current.
    profileUser, // Provide the name, picture and join date.
    recentOrders, // Supply up to three orders for the overview.
    cartItems, // Provide the formatted rows for the cart preview.
    cartSubtotalLabel: money(cartSubtotal), // Turn the subtotal into text or an unavailable label.
    cartCount, // Give the page and navbar the total number of units.
    savedCards // Provide only the display fields for saved cards.
  }); // Finish rendering the chosen profile page.
}; // End the shared profile handler.

// The original checkout route requests its own view. The project currently has only the cart panel.
exports.checkout = (req, res) => { // Expose the existing handler for /checkout.
  res.render("checkout"); // Ask Pug for views/checkout.pug, which is absent in this version.
}; // End the checkout handler.

// Shop page. Supply all products and the option lists used by the catalog controls.
// Shop page. Supply all products from the database and the option lists used by the catalog controls.
// Shop page. Read the filter values from the address, then query only the matching products.
exports.shop = (req, res) => { // Expose the handler for /shop.
  const q = String(req.query.q || "").trim(); // Read the search text, or use an empty string if there is none.
  const category = String(req.query.category || "").trim(); // Read the chosen category, or use an empty string.
  const minPrice = Number.parseFloat(req.query.minPrice); // Convert the lowest price from text to a number (NaN if blank).
  const maxPrice = Number.parseFloat(req.query.maxPrice); // Convert the highest price from text to a number (NaN if blank).

  const conditions = []; // Collect one piece of the WHERE clause for each filter that is used.
  const params = []; // Collect the values for the ? marks, in the same order as the conditions.

  if (q) { // Only filter by text when the visitor typed something.
    const escaped = q.replace(/[\\%_]/g, "\\$&"); // Escape %, _ and \ so they are searched literally.
    conditions.push("(name LIKE ? ESCAPE '\\' OR description LIKE ? ESCAPE '\\')"); // Match the text in the name or the description.
    params.push(`%${escaped}%`, `%${escaped}%`); // Wrap the text in % so it can appear anywhere, once per ? mark.
  } // End the text filter.

  if (category) { // Only filter by category when one was chosen.
    conditions.push("category = ?"); // Keep only products in exactly this category.
    params.push(category); // Supply the category as a safe value.
  } // End the category filter.

  if (Number.isFinite(minPrice) && minPrice >= 0) { // Only use the lowest price if it is a valid number.
    conditions.push("price_cents >= ?"); // Keep products at or above the lowest price.
    params.push(Math.round(minPrice * 100)); // Convert dollars to cents, because the database stores cents.
  } // End the minimum price filter.

  if (Number.isFinite(maxPrice) && maxPrice >= 0) { // Only use the highest price if it is a valid number.
    conditions.push("price_cents <= ?"); // Keep products at or below the highest price.
    params.push(Math.round(maxPrice * 100)); // Convert dollars to cents.
  } // End the maximum price filter.

  const where = conditions.length ? `WHERE ${conditions.join(" AND ")}` : ""; // Join the conditions, or use no WHERE at all.

  const items = db.prepare(`${productSelect} ${where} ORDER BY id`).all(...params); // Run the query with the values passed separately.

  const categories = db.prepare( // Ask the database which categories exist so the dropdown is always accurate.
    "SELECT DISTINCT category FROM products WHERE category IS NOT NULL ORDER BY category" // List each category once, alphabetically.
  ).all().map(row => row.category); // Turn the rows into a plain list of names.

  const timePeriods = []; // Keep this empty for now, because products have no time period column yet.

  const filters = { q, category, minPrice: req.query.minPrice || "", maxPrice: req.query.maxPrice || "" }; // Remember the choices so the form can show them again.

  res.render("item-catelog", { items, timePeriods, categories, filters }); // Send everything to the template.
}; // End the catalog handler.

// Login page. This handler displays the form and does not process submitted credentials.
exports.login = (req, res) => { // Expose the handler for GET /login.
  res.render("login"); // Render the email and password fields in login.pug.
}; // End the login page handler.
