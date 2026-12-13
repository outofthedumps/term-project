// The shop displays every record below. The home page looks up three of them by ID.
// Keep IDs unique and stable so featured products still match when this list is reordered.

const items = [ // Start the ordered list that the catalog will display.

  // Obama's Birth Certificate. Shown in the full catalog.
  { // Group the fields for product 1 in one record.
    id: 1, // Identify this product independently of its position in the list.
    name: "Obama's Birth Certificate", // Supply the card heading and fallback image description.
    category: "Political Memorabilia", // Show this group above the product name.
    description: "A replica of one of the most photocopied documents in modern politics. Frame not included.", // Give the card its short parody description.
    price: 19.99, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/birth-certificate.svg", // Load the matching illustration from public/images.
    badge: "Replica" // Display this short label over the shop image.
  }, // Finish the record for product 1.

  // Hunter Biden's Laptop. Shown in the full catalog.
  { // Group the fields for product 2 in one record.
    id: 2, // Identify this product independently of its position in the list.
    name: "Hunter Biden's Laptop", // Supply the card heading and fallback image description.
    category: "Political Memorabilia", // Show this group above the product name.
    description: "Pre-owned laptop. Comes with a repair receipt and a great many opinions.", // Give the card its short parody description.
    price: 249.99, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/laptop.svg", // Load the matching illustration from public/images.
    badge: "Used" // Display this short label over the shop image.
  }, // Finish the record for product 2.

  // Folder of Hillary Clinton's Emails. Shown in the full catalog.
  { // Group the fields for product 3 in one record.
    id: 3, // Identify this product independently of its position in the list.
    name: "Folder of Hillary Clinton's Emails", // Supply the card heading and fallback image description.
    category: "Government Records", // Show this group above the product name.
    description: "An extremely thick folder. Reply-all not included.", // Give the card its short parody description.
    price: 29.99, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/email-folder.svg", // Load the matching illustration from public/images.
    badge: null // Leave the image without a badge.
  }, // Finish the record for product 3.

  // Deed to the Gulf of America. Shown in the full catalog.
  { // Group the fields for product 4 in one record.
    id: 4, // Identify this product independently of its position in the list.
    name: "Deed to the Gulf of America", // Supply the card heading and fallback image description.
    category: "Real Estate", // Show this group above the product name.
    description: "Prime waterfront property. Water included, tides may vary, maps may disagree on the name.", // Give the card its short parody description.
    price: 4999.99, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/gulf-deed.svg", // Load the matching illustration from public/images.
    badge: "Waterfront" // Display this short label over the shop image.
  }, // Finish the record for product 4.

  // The Missing 2020 Election Ballots. Shown in the full catalog.
  { // Group the fields for product 5 in one record.
    id: 5, // Identify this product independently of its position in the list.
    name: "The Missing 2020 Election Ballots", // Supply the card heading and fallback image description.
    category: "Unsolved Mysteries", // Show this group above the product name.
    description: "A legendary item that shows up in many arguments and no warehouse. Out of stock indefinitely.", // Give the card its short parody description.
    price: 0.01, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/ballots.svg", // Load the matching illustration from public/images.
    badge: "Out of stock" // Display this short label over the shop image.
  }, // Finish the record for product 5.

  // Trump's Tax Returns. Shown in the full catalog.
  { // Group the fields for product 6 in one record.
    id: 6, // Identify this product independently of its position in the list.
    name: "Trump's Tax Returns", // Supply the card heading and fallback image description.
    category: "Government Records", // Show this group above the product name.
    description: "A long-requested item. Please allow several years for delivery.", // Give the card its short parody description.
    price: 45.0, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/tax-returns.svg", // Load the matching illustration from public/images.
    badge: "Backordered" // Display this short label over the shop image.
  }, // Finish the record for product 6.

  // Tea from the Boston Tea Party. Also shown on the home page.
  { // Group the fields for product 7 in one record.
    id: 7, // Match this product to a featured slot on the home page.
    name: "Tea from the Boston Tea Party", // Supply the card heading and fallback image description.
    category: "Historical Relics", // Show this group above the product name.
    description: "Steeped in Boston Harbor since 1773, when 342 chests went overboard. Slightly salty.", // Give the card its short parody description.
    price: 17.73, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/tea.svg", // Load the matching illustration from public/images.
    badge: "Salty" // Display this short label over the shop image.
  }, // Finish the record for product 7.

  // President Taft's Bathtub. Shown in the full catalog.
  { // Group the fields for product 8 in one record.
    id: 8, // Identify this product independently of its position in the list.
    name: "President Taft's Bathtub", // Supply the card heading and fallback image description.
    category: "Historical Relics", // Show this group above the product name.
    description: "Custom-made and famously roomy. Photographed with four grown men inside.", // Give the card its short parody description.
    price: 1909.0, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/taft-bathtub.svg", // Load the matching illustration from public/images.
    badge: "Roomy" // Display this short label over the shop image.
  }, // Finish the record for product 8.

  // A Tour of Area 51. Also shown on the home page.
  { // Group the fields for product 9 in one record.
    id: 9, // Match this product to a featured slot on the home page.
    name: "A Tour of Area 51", // Supply the card heading and fallback image description.
    category: "Classified", // Show this group above the product name.
    description: "Guided tour of the Nevada site. Please do not wander off, ask questions, or look up.", // Give the card its short parody description.
    price: 51.0, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/area-51-tour.svg", // Load the matching illustration from public/images.
    badge: "Classified" // Display this short label over the shop image.
  }, // Finish the record for product 9.

  // The Deed to Greenland. Shown in the full catalog.
  { // Group the fields for product 10 in one record.
    id: 10, // Identify this product independently of its position in the list.
    name: "The Deed to Greenland", // Supply the card heading and fallback image description.
    category: "Real Estate", // Show this group above the product name.
    description: "Cold, enormous, and very hard to gift wrap. Some additional paperwork may be required.", // Give the card its short parody description.
    price: 999999.99, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/greenland-deed.svg", // Load the matching illustration from public/images.
    badge: "Chilly" // Display this short label over the shop image.
  }, // Finish the record for product 10.

  // The Missing Watergate Tapes. Shown in the full catalog.
  { // Group the fields for product 11 in one record.
    id: 11, // Identify this product independently of its position in the list.
    name: "The Missing Watergate Tapes", // Supply the card heading and fallback image description.
    category: "Government Records", // Show this group above the product name.
    description: "Contains 18½ minutes of nothing. Thoroughly erased for your convenience.", // Give the card its short parody description.
    price: 18.5, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/watergate-tapes.svg", // Load the matching illustration from public/images.
    badge: "Erased" // Display this short label over the shop image.
  }, // Finish the record for product 11.

  // Ulysses S. Grant's Whiskey Ring. Shown in the full catalog.
  { // Group the fields for product 12 in one record.
    id: 12, // Identify this product independently of its position in the list.
    name: "Ulysses S. Grant's Whiskey Ring", // Supply the card heading and fallback image description.
    category: "Historical Relics", // Show this group above the product name.
    description: "Not a ring you can wear. A tax scandal from the 1870s you can frame.", // Give the card its short parody description.
    price: 18.75, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/whiskey-ring.svg", // Load the matching illustration from public/images.
    badge: "Scandal" // Display this short label over the shop image.
  }, // Finish the record for product 12.

  // Missing Weapons of Mass Destruction. Shown in the full catalog.
  { // Group the fields for product 13 in one record.
    id: 13, // Identify this product independently of its position in the list.
    name: "Missing Weapons of Mass Destruction", // Supply the card heading and fallback image description.
    category: "Unsolved Mysteries", // Show this group above the product name.
    description: "Extensively searched for, never found. Search parties welcome.", // Give the card its short parody description.
    price: 20.03, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/missing-wmds.svg", // Load the matching illustration from public/images.
    badge: "Missing" // Display this short label over the shop image.
  }, // Finish the record for product 13.

  // The Original Moon Landing Tapes. Shown in the full catalog.
  { // Group the fields for product 14 in one record.
    id: 14, // Identify this product independently of its position in the list.
    name: "The Original Moon Landing Tapes", // Supply the card heading and fallback image description.
    category: "Government Records", // Show this group above the product name.
    description: "The original Apollo 11 tapes were reportedly erased and reused. This is the part where we say we looked everywhere.", // Give the card its short parody description.
    price: 19.69, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/moon-tapes.svg", // Load the matching illustration from public/images.
    badge: "Taped over" // Display this short label over the shop image.
  }, // Finish the record for product 14.

  // The Receipt for the Louisiana Purchase. Shown in the full catalog.
  { // Group the fields for product 15 in one record.
    id: 15, // Identify this product independently of its position in the list.
    name: "The Receipt for the Louisiana Purchase", // Supply the card heading and fallback image description.
    category: "Real Estate", // Show this group above the product name.
    description: "Original sale: $15 million for 828,000 square miles. No returns, no exchanges.", // Give the card its short parody description.
    price: 15.0, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/louisiana-receipt.svg", // Load the matching illustration from public/images.
    badge: "No returns" // Display this short label over the shop image.
  }, // Finish the record for product 15.

  // The Keys to Fort Knox. Shown in the full catalog.
  { // Group the fields for product 16 in one record.
    id: 16, // Identify this product independently of its position in the list.
    name: "The Keys to Fort Knox", // Supply the card heading and fallback image description.
    category: "Classified", // Show this group above the product name.
    description: "Opens one door. Which one? That's classified.", // Give the card its short parody description.
    price: 79.99, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/fort-knox-keys.svg", // Load the matching illustration from public/images.
    badge: "Keys only" // Display this short label over the shop image.
  }, // Finish the record for product 16.

  // The Electoral College Instruction Manual. Shown in the full catalog.
  { // Group the fields for product 17 in one record.
    id: 17, // Identify this product independently of its position in the list.
    name: "The Electoral College Instruction Manual", // Supply the card heading and fallback image description.
    category: "Government Records", // Show this group above the product name.
    description: "538 electors, many steps. Some assembly required, then some more assembly.", // Give the card its short parody description.
    price: 5.38, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/electoral-college-manual.svg", // Load the matching illustration from public/images.
    badge: "Some assembly" // Display this short label over the shop image.
  }, // Finish the record for product 17.

  // JFK's Brain. Shown in the full catalog.
  { // Group the fields for product 18 in one record.
    id: 18, // Identify this product independently of its position in the list.
    name: "JFK's Brain", // Supply the card heading and fallback image description.
    category: "Unsolved Mysteries", // Show this group above the product name.
    description: "Missing from the National Archives since 1966. Please check your attic.", // Give the card its short parody description.
    price: 35.0, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/empty-jar.svg", // Load the matching illustration from public/images.
    badge: "Missing" // Display this short label over the shop image.
  }, // Finish the record for product 18.

  // Jimmy Hoffa's Remains. Shown in the full catalog.
  { // Group the fields for product 19 in one record.
    id: 19, // Identify this product independently of its position in the list.
    name: "Jimmy Hoffa's Remains", // Supply the card heading and fallback image description.
    category: "Unsolved Mysteries", // Show this group above the product name.
    description: "Possibly under a stadium, possibly not. Shovel sold separately.", // Give the card its short parody description.
    price: 19.75, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/dig-site.svg", // Load the matching illustration from public/images.
    badge: "Whereabouts unknown" // Display this short label over the shop image.
  }, // Finish the record for product 19.

  // D.B. Cooper's Missing Ransom Money. Also shown on the home page.
  { // Group the fields for product 20 in one record.
    id: 20, // Match this product to a featured slot on the home page.
    name: "D.B. Cooper's Missing Ransom Money", // Supply the card heading and fallback image description.
    category: "Unsolved Mysteries", // Show this group above the product name.
    description: "$200,000 in twenties, mostly unaccounted for since 1971. A few bills turned up in 1980.", // Give the card its short parody description.
    price: 200000.0, // Store the unit price in dollars. The card adds the currency symbol.
    imageUrl: "/images/db-cooper-money.svg", // Load the matching illustration from public/images.
    badge: "At large" // Display this short label over the shop image.
  } // Finish the record for product 20.
]; // Finish the list of products.

module.exports = items; // Make this list available to the home and shop controllers.
