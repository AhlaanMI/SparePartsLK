const mongoose = require("mongoose");
require("dotenv").config();

const createIndexes = async () => {
  try {
    console.log("\n=== Creating Database Indexes ===\n");

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✓ Connected to MongoDB");

    const db = mongoose.connection.db;

    // User indexes
    console.log("\nCreating User indexes...");
    await db.collection("users").createIndex({ email: 1 }, { unique: true });
    await db.collection("users").createIndex({ role: 1 });
    await db.collection("users").createIndex({ isActive: 1 });
    await db.collection("users").createIndex({ createdAt: -1 });
    console.log("✓ User indexes created");

    // Product/SparePart indexes
    console.log("\nCreating Product indexes...");
    await db.collection("spareparts").createIndex({ name: 1 });
    await db
      .collection("spareparts")
      .createIndex({ partNumber: 1 }, { unique: true });
    await db.collection("spareparts").createIndex({ category: 1 });
    await db.collection("spareparts").createIndex({ status: 1 });
    await db.collection("spareparts").createIndex({ createdAt: -1 });
    await db
      .collection("spareparts")
      .createIndex({ name: "text", partNumber: "text", description: "text" });
    console.log("✓ Product indexes created");

    // Order indexes
    console.log("\nCreating Order indexes...");
    await db
      .collection("orders")
      .createIndex({ orderNumber: 1 }, { unique: true });
    await db.collection("orders").createIndex({ user: 1 });
    await db.collection("orders").createIndex({ status: 1 });
    await db.collection("orders").createIndex({ createdAt: -1 });
    await db.collection("orders").createIndex({ "items.product": 1 });
    console.log("✓ Order indexes created");

    // Category indexes
    console.log("\nCreating Category indexes...");
    await db
      .collection("categories")
      .createIndex({ name: 1 }, { unique: true });
    await db.collection("categories").createIndex({ parent: 1 });
    await db.collection("categories").createIndex({ isActive: 1 });
    console.log("✓ Category indexes created");

    console.log("\n✓ All indexes created successfully!");

    // Show existing indexes
    console.log("\n=== Current Indexes ===");
    const collections = ["users", "spareparts", "orders", "categories"];
    for (const collectionName of collections) {
      const indexes = await db.collection(collectionName).indexes();
      console.log(`\n${collectionName}:`);
      indexes.forEach((index) => {
        console.log(`  - ${index.name}: ${JSON.stringify(index.key)}`);
      });
    }

    process.exit(0);
  } catch (error) {
    console.error("\n✗ Error:", error.message);
    process.exit(1);
  }
};

createIndexes();
