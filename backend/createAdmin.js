const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const readline = require("readline");
const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

const question = (query) => {
  return new Promise((resolve) => {
    rl.question(query, resolve);
  });
};

const createAdmin = async () => {
  try {
    console.log("\n=== Create Admin User ===\n");

    // Connect to MongoDB (exact same way as createIndexes)
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✓ Connected to MongoDB");

    // Define User schema inline to avoid circular dependencies
    const userSchema = new mongoose.Schema({
      name: { type: String, required: true },
      email: { type: String, required: true, unique: true, lowercase: true },
      password: { type: String, required: true },
      phone: String,
      role: { type: String, enum: ["admin", "customer"], default: "customer" },
      isActive: { type: Boolean, default: true },
    }, { timestamps: true });

    const User = mongoose.models.User || mongoose.model("User", userSchema);

    // Get admin details
    const name = await question("Admin Name: ");
    if (!name || name.trim().length === 0) {
      throw new Error("Name is required");
    }

    const email = await question("Admin Email: ");
    if (!email || !email.includes("@")) {
      throw new Error("Valid email is required");
    }

    // Check if user exists
    const existingUser = await User.findOne({ email: email.toLowerCase() });
    if (existingUser) {
      throw new Error(`User with email ${email} already exists`);
    }

    const password = await question("Password (min 8 characters): ");
    if (!password || password.length < 8) {
      throw new Error("Password must be at least 8 characters long");
    }

    const phone = await question("Phone (optional): ");

    // Hash password manually
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create admin user
    const admin = await User.create({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password: hashedPassword,
      phone: phone.trim() || undefined,
      role: "admin",
      isActive: true,
    });

    console.log("\n✓ Admin user created successfully!");
    console.log("\nDetails:");
    console.log(`  ID: ${admin._id}`);
    console.log(`  Name: ${admin.name}`);
    console.log(`  Email: ${admin.email}`);
    console.log(`  Role: ${admin.role}`);

    process.exit(0);
  } catch (error) {
    console.error("\n✗ Error:", error.message);
    process.exit(1);
  } finally {
    rl.close();
  }
};

// Handle Ctrl+C
rl.on("SIGINT", () => {
  console.log("\n\nOperation cancelled");
  process.exit(1);
});

createAdmin();
