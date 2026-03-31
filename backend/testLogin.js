const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");

const testLogin = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("✓ Connected to MongoDB\n");

    // Find the admin user
    const user = await User.findOne({ email: "ahlan@gmail.com" }).select(
      "+password",
    );

    if (!user) {
      console.log("✗ User not found");
      process.exit(1);
    }

    console.log("User found:");
    console.log("  Email:", user.email);
    console.log("  Role:", user.role);
    console.log(
      "  Password hash starts with:",
      user.password.substring(0, 20) + "...",
    );

    // Test password
    const testPassword = "ahlan4321";
    const isMatch = await user.comparePassword(testPassword);

    console.log("\nPassword test:");
    console.log("  Testing password:", testPassword);
    console.log("  Match:", isMatch ? "✓ YES" : "✗ NO");

    if (!isMatch) {
      console.log("\n⚠️  Password doesn't match! Updating it...");
      user.password = testPassword;
      await user.save();
      console.log("✓ Password updated successfully!");
    }

    process.exit(0);
  } catch (error) {
    console.error("Error:", error.message);
    process.exit(1);
  }
};

testLogin();
