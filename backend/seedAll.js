const crypto = require("crypto");
const bcrypt = require("bcryptjs");
const mongoose = require("mongoose");
require("dotenv").config();

const {
  User,
  Product,
  Category,
  Order,
  Cart,
  Review,
  VehicleCompatibility,
  RefreshToken,
  SparePart,
} = require("./models");
const {
  ROLES,
  ORDER_STATUS,
  PAYMENT_METHOD,
  PAYMENT_STATUS,
  REVIEW_STATUS,
} = require("./utils/constants");

const SHOULD_RESET = !process.argv.includes("--no-reset");

const randomToken = () => crypto.randomBytes(48).toString("hex");
const toSlug = (value) =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const seedAll = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in .env");
    }

    await mongoose.connect(process.env.MONGO_URI);
    console.log("✓ Connected to MongoDB");

    if (SHOULD_RESET) {
      console.log(
        "\nReset mode: deleting existing documents from seeded collections...",
      );
      await Promise.all([
        RefreshToken.deleteMany({}),
        Review.deleteMany({}),
        Cart.deleteMany({}),
        Order.deleteMany({}),
        SparePart.deleteMany({}),
        Product.deleteMany({}),
        VehicleCompatibility.deleteMany({}),
        Category.deleteMany({}),
        User.deleteMany({}),
      ]);
      console.log("✓ Existing data cleared");
    } else {
      console.log("\nNo-reset mode: appending seed data where possible");
    }

    console.log("\nSeeding users...");
    const now = new Date();

    const adminUser = { _id: new mongoose.Types.ObjectId() };
    const customerOne = { _id: new mongoose.Types.ObjectId() };
    const customerTwo = { _id: new mongoose.Types.ObjectId() };

    await User.collection.insertMany([
      {
        _id: adminUser._id,
        name: "System Admin",
        email: "admin@sparepartslk.com",
        password: await bcrypt.hash("Admin@123", 12),
        phone: "+94 771234567",
        role: ROLES.ADMIN,
        isActive: true,
        isEmailVerified: true,
        addresses: [
          {
            label: "Office",
            fullName: "System Admin",
            phone: "+94 771234567",
            street: "No 25, Main Street",
            city: "Kandy",
            district: "Kandy",
            postalCode: "20000",
            isDefault: true,
          },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: customerOne._id,
        name: "Nimal Perera",
        email: "nimal@example.com",
        password: await bcrypt.hash("Customer@123", 12),
        phone: "+94 772223334",
        role: ROLES.CUSTOMER,
        isActive: true,
        isEmailVerified: true,
        addresses: [
          {
            label: "Home",
            fullName: "Nimal Perera",
            phone: "+94 772223334",
            street: "No 10, Temple Road",
            city: "Colombo",
            district: "Colombo",
            postalCode: "10100",
            isDefault: true,
          },
        ],
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: customerTwo._id,
        name: "Sanjaya Silva",
        email: "sanjaya@example.com",
        password: await bcrypt.hash("Customer@123", 12),
        phone: "+94 776667778",
        role: ROLES.CUSTOMER,
        isActive: true,
        isEmailVerified: true,
        addresses: [
          {
            label: "Home",
            fullName: "Sanjaya Silva",
            phone: "+94 776667778",
            street: "No 88, Station Road",
            city: "Mawanella",
            district: "Kegalle",
            postalCode: "71500",
            isDefault: true,
          },
        ],
        createdAt: now,
        updatedAt: now,
      },
    ]);
    console.log("✓ Users seeded");

    console.log("\nSeeding categories...");
    const engineCategory = { _id: new mongoose.Types.ObjectId() };
    const brakeCategory = { _id: new mongoose.Types.ObjectId() };
    const suspensionCategory = { _id: new mongoose.Types.ObjectId() };
    const filtersCategory = { _id: new mongoose.Types.ObjectId() };

    await Category.collection.insertMany([
      {
        _id: engineCategory._id,
        name: "Engine Parts",
        slug: toSlug("Engine Parts"),
        description: "Engine-related parts for various vehicle models",
        parent: null,
        level: 0,
        isActive: true,
        isFeatured: true,
        sortOrder: 1,
        productCount: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: brakeCategory._id,
        name: "Brake Parts",
        slug: toSlug("Brake Parts"),
        description: "Brake pads, discs and hydraulic brake components",
        parent: null,
        level: 0,
        isActive: true,
        isFeatured: true,
        sortOrder: 2,
        productCount: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: suspensionCategory._id,
        name: "Suspension Parts",
        slug: toSlug("Suspension Parts"),
        description: "Suspension, shock absorbers and control arms",
        parent: null,
        level: 0,
        isActive: true,
        isFeatured: false,
        sortOrder: 3,
        productCount: 0,
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: filtersCategory._id,
        name: "Filters",
        slug: toSlug("Filters"),
        description: "Air, oil and fuel filters",
        parent: engineCategory._id,
        level: 1,
        isActive: true,
        isFeatured: false,
        sortOrder: 1,
        productCount: 0,
        createdAt: now,
        updatedAt: now,
      },
    ]);
    console.log("✓ Categories seeded");

    console.log("\nSeeding vehicle compatibility...");
    const corollaVehicle = await VehicleCompatibility.create({
      make: "Toyota",
      model: "Corolla",
      yearStart: 2012,
      yearEnd: 2022,
      vehicleType: "Car",
      engineType: "1.5L Petrol",
      bodyStyle: "Sedan",
    });

    const priusVehicle = await VehicleCompatibility.create({
      make: "Toyota",
      model: "Prius",
      yearStart: 2010,
      yearEnd: 2020,
      vehicleType: "Car",
      engineType: "1.8L Hybrid",
      bodyStyle: "Hatchback",
    });

    const civicVehicle = await VehicleCompatibility.create({
      make: "Honda",
      model: "Civic",
      yearStart: 2011,
      yearEnd: 2021,
      vehicleType: "Car",
      engineType: "1.8L Petrol",
      bodyStyle: "Sedan",
    });

    const vanVehicle = await VehicleCompatibility.create({
      make: "Nissan",
      model: "NV200",
      yearStart: 2013,
      yearEnd: 2022,
      vehicleType: "Van",
      engineType: "1.6L Petrol",
      bodyStyle: "Van",
    });
    console.log("✓ Vehicle compatibility seeded");

    console.log("\nSeeding products...");
    const products = await Product.insertMany([
      {
        name: "Toyota Corolla Premium Brake Pad Set",
        slug: toSlug("Toyota Corolla Premium Brake Pad Set"),
        description:
          "High-performance ceramic brake pad set for smooth and quiet braking.",
        shortDescription: "Premium ceramic brake pads",
        partNumber: "BP-TY-COR-001",
        sku: "PRD-BRK-001",
        price: 18500,
        compareAtPrice: 21000,
        stock: 24,
        lowStockThreshold: 5,
        category: brakeCategory._id,
        brand: "Akebono",
        manufacturer: "Akebono",
        compatibleVehicles: [corollaVehicle._id, priusVehicle._id],
        images: [
          {
            url: "https://images.unsplash.com/photo-1487754180451-c456f719a1fc",
            alt: "Brake pad set",
            isPrimary: true,
          },
        ],
        condition: "new",
        warranty: {
          duration: 6,
          unit: "months",
          description: "Manufacturing defects only",
        },
        isActive: true,
        isFeatured: true,
      },
      {
        name: "Honda Civic Oil Filter",
        slug: toSlug("Honda Civic Oil Filter"),
        description:
          "OEM-style oil filter for Honda Civic with high filtration efficiency.",
        shortDescription: "Durable oil filter",
        partNumber: "OF-HN-CVC-004",
        sku: "PRD-FLT-004",
        price: 4500,
        compareAtPrice: 5200,
        stock: 60,
        lowStockThreshold: 8,
        category: filtersCategory._id,
        brand: "Bosch",
        manufacturer: "Bosch",
        compatibleVehicles: [civicVehicle._id],
        images: [
          {
            url: "https://images.unsplash.com/photo-1486262715619-67b85e0b08d3",
            alt: "Oil filter",
            isPrimary: true,
          },
        ],
        condition: "new",
        warranty: {
          duration: 3,
          unit: "months",
          description: "Filter media warranty",
        },
        isActive: true,
        isFeatured: false,
      },
      {
        name: "Nissan NV200 Shock Absorber Front",
        slug: toSlug("Nissan NV200 Shock Absorber Front"),
        description:
          "Front shock absorber designed for durability and stable handling.",
        shortDescription: "Front shock absorber",
        partNumber: "SA-NS-NV2-010",
        sku: "PRD-SUS-010",
        price: 23000,
        compareAtPrice: 26000,
        stock: 16,
        lowStockThreshold: 4,
        category: suspensionCategory._id,
        brand: "KYB",
        manufacturer: "KYB",
        compatibleVehicles: [vanVehicle._id],
        images: [
          {
            url: "https://images.unsplash.com/photo-1619642751034-765dfdf7c58e",
            alt: "Shock absorber",
            isPrimary: true,
          },
        ],
        condition: "new",
        warranty: {
          duration: 12,
          unit: "months",
          description: "Performance warranty",
        },
        isActive: true,
        isFeatured: true,
      },
    ]);
    console.log("✓ Products seeded");

    console.log("\nSeeding spare parts...");
    try {
      await mongoose.connection.db
        .collection("spareparts")
        .dropIndex("partNumber_1");
      console.log("✓ Dropped stale index: spareparts.partNumber_1");
    } catch (indexError) {
      if (!String(indexError.message).includes("index not found")) {
        throw indexError;
      }
    }

    const spareParts = await SparePart.insertMany([
      {
        name: "Toyota Corolla Air Filter",
        sku: "SP-TOY-AF-001",
        brand: "Denso",
        vehicleBrand: "Toyota",
        vehicleModel: "Corolla",
        vehicleYearRange: { from: 2012, to: 2022 },
        category: filtersCategory._id,
        price: 6500,
        stock: 50,
        description: "High-airflow air filter for Corolla engines.",
        isFeatured: true,
      },
      {
        name: "Toyota Prius Rear Brake Pad",
        sku: "SP-TOY-BP-002",
        brand: "Akebono",
        vehicleBrand: "Toyota",
        vehicleModel: "Prius",
        vehicleYearRange: { from: 2010, to: 2020 },
        category: brakeCategory._id,
        price: 12800,
        stock: 32,
        description: "Low-noise rear ceramic brake pads.",
        isFeatured: true,
      },
      {
        name: "Honda Civic Fuel Filter",
        sku: "SP-HON-FF-003",
        brand: "Bosch",
        vehicleBrand: "Honda",
        vehicleModel: "Civic",
        vehicleYearRange: { from: 2011, to: 2021 },
        category: filtersCategory._id,
        price: 5900,
        stock: 42,
        description: "Fine-grade fuel filter for better engine efficiency.",
        isFeatured: false,
      },
      {
        name: "Nissan NV200 Front Coil Spring",
        sku: "SP-NIS-CS-004",
        brand: "Monroe",
        vehicleBrand: "Nissan",
        vehicleModel: "NV200",
        vehicleYearRange: { from: 2013, to: 2022 },
        category: suspensionCategory._id,
        price: 17400,
        stock: 20,
        description: "Durable front coil spring for cargo support.",
        isFeatured: false,
      },
      {
        name: "Toyota Corolla Water Pump",
        sku: "SP-TOY-WP-005",
        brand: "Aisin",
        vehicleBrand: "Toyota",
        vehicleModel: "Corolla",
        vehicleYearRange: { from: 2012, to: 2022 },
        category: engineCategory._id,
        price: 21500,
        stock: 14,
        description: "OEM-grade water pump assembly.",
        isFeatured: true,
      },
    ]);
    console.log("✓ Spare parts seeded");

    console.log("\nUpdating category product counts...");
    const categoryCounts = await SparePart.aggregate([
      {
        $group: {
          _id: "$category",
          count: { $sum: 1 },
        },
      },
    ]);

    const updates = categoryCounts.map((entry) =>
      Category.updateOne(
        { _id: entry._id },
        { $set: { productCount: entry.count } },
      ),
    );
    await Promise.all(updates);
    console.log("✓ Category product counts updated");

    console.log("\nSeeding orders...");
    const deliveredOrder = { _id: new mongoose.Types.ObjectId() };
    const processingOrder = { _id: new mongoose.Types.ObjectId() };

    await Order.collection.insertMany([
      {
        _id: deliveredOrder._id,
        orderNumber: "SP26030001",
        user: customerOne._id,
        items: [
          {
            product: products[0]._id,
            name: products[0].name,
            partNumber: products[0].partNumber,
            quantity: 1,
            price: products[0].price,
            selectedVehicle: corollaVehicle._id,
          },
          {
            product: products[1]._id,
            name: products[1].name,
            partNumber: products[1].partNumber,
            quantity: 2,
            price: products[1].price,
            selectedVehicle: civicVehicle._id,
          },
        ],
        subtotal: products[0].price + products[1].price * 2,
        shippingCost: 1000,
        discount: 0,
        totalAmount: products[0].price + products[1].price * 2 + 1000,
        shippingAddress: {
          fullName: "Nimal Perera",
          phone: "+94 772223334",
          street: "No 10, Temple Road",
          city: "Colombo",
          district: "Colombo",
          postalCode: "10100",
        },
        payment: {
          method: PAYMENT_METHOD.CASH_ON_DELIVERY,
          status: PAYMENT_STATUS.COMPLETED,
          paidAt: new Date(),
        },
        status: ORDER_STATUS.DELIVERED,
        statusHistory: [
          {
            status: ORDER_STATUS.DELIVERED,
            updatedBy: adminUser._id,
            note: "Seeded",
          },
        ],
        customerNotes: "Please call before delivery",
        createdAt: now,
        updatedAt: now,
      },
      {
        _id: processingOrder._id,
        orderNumber: "SP26030002",
        user: customerTwo._id,
        items: [
          {
            product: products[2]._id,
            name: products[2].name,
            partNumber: products[2].partNumber,
            quantity: 1,
            price: products[2].price,
            selectedVehicle: vanVehicle._id,
          },
        ],
        subtotal: products[2].price,
        shippingCost: 1200,
        discount: 500,
        couponCode: "NEWUSER500",
        totalAmount: products[2].price + 1200 - 500,
        shippingAddress: {
          fullName: "Sanjaya Silva",
          phone: "+94 776667778",
          street: "No 88, Station Road",
          city: "Mawanella",
          district: "Kegalle",
          postalCode: "71500",
        },
        payment: {
          method: PAYMENT_METHOD.BANK_TRANSFER,
          status: PAYMENT_STATUS.PENDING,
        },
        status: ORDER_STATUS.PROCESSING,
        statusHistory: [
          {
            status: ORDER_STATUS.PROCESSING,
            updatedBy: adminUser._id,
            note: "Seeded",
          },
        ],
        customerNotes: "Need invoice copy",
        createdAt: now,
        updatedAt: now,
      },
    ]);
    console.log("✓ Orders seeded");

    console.log("\nSeeding carts...");
    await Cart.create({
      user: customerOne._id,
      items: [
        {
          product: products[2]._id,
          quantity: 1,
          priceAtAdd: products[2].price,
          selectedVehicle: vanVehicle._id,
        },
      ],
      couponCode: "SAVE200",
      discountAmount: 200,
      notes: "Confirm stock before checkout",
    });

    await Cart.create({
      user: customerTwo._id,
      items: [
        {
          product: products[1]._id,
          quantity: 2,
          priceAtAdd: products[1].price,
          selectedVehicle: civicVehicle._id,
        },
      ],
      discountAmount: 0,
    });
    console.log("✓ Carts seeded");

    console.log("\nSeeding reviews...");
    await Review.collection.insertMany([
      {
        product: products[0]._id,
        user: customerOne._id,
        order: deliveredOrder._id,
        rating: 5,
        title: "Excellent quality",
        comment: "Brake response improved immediately after installation.",
        pros: ["Good fitment", "Quiet braking"],
        cons: ["Packaging can improve"],
        vehicleUsed: corollaVehicle._id,
        verifiedPurchase: true,
        status: REVIEW_STATUS.APPROVED,
        moderatedBy: adminUser._id,
        moderatedAt: new Date(),
        moderationNotes: "Legitimate delivered order",
        helpfulVotes: 3,
        unhelpfulVotes: 0,
        voters: [],
        createdAt: now,
        updatedAt: now,
      },
      {
        product: products[1]._id,
        user: customerTwo._id,
        rating: 4,
        title: "Value for money",
        comment: "Good quality filter and easy to install.",
        pros: ["Affordable", "Good performance"],
        cons: ["Delivery took one extra day"],
        vehicleUsed: civicVehicle._id,
        verifiedPurchase: false,
        status: REVIEW_STATUS.APPROVED,
        moderatedBy: adminUser._id,
        moderatedAt: new Date(),
        moderationNotes: "Approved after content check",
        helpfulVotes: 1,
        unhelpfulVotes: 0,
        voters: [],
        createdAt: now,
        updatedAt: now,
      },
    ]);

    await Product.updateOne(
      { _id: products[0]._id },
      {
        $set: { "reviewStats.averageRating": 5, "reviewStats.reviewCount": 1 },
      },
    );
    await Product.updateOne(
      { _id: products[1]._id },
      {
        $set: { "reviewStats.averageRating": 4, "reviewStats.reviewCount": 1 },
      },
    );
    console.log("✓ Reviews seeded");

    console.log("\nSeeding refresh tokens...");
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await RefreshToken.insertMany([
      {
        token: randomToken(),
        user: customerOne._id,
        expiresAt,
        userAgent: "SeedScript/1.0",
        ipAddress: "127.0.0.1",
        isRevoked: false,
      },
      {
        token: randomToken(),
        user: customerTwo._id,
        expiresAt,
        userAgent: "SeedScript/1.0",
        ipAddress: "127.0.0.1",
        isRevoked: false,
      },
    ]);
    console.log("✓ Refresh tokens seeded");

    const summary = {
      users: await User.countDocuments(),
      categories: await Category.countDocuments(),
      vehicles: await VehicleCompatibility.countDocuments(),
      products: await Product.countDocuments(),
      spareParts: await SparePart.countDocuments(),
      orders: await Order.countDocuments(),
      carts: await Cart.countDocuments(),
      reviews: await Review.countDocuments(),
      refreshTokens: await RefreshToken.countDocuments(),
    };

    console.log("\n=== Seed Summary ===");
    Object.entries(summary).forEach(([key, value]) => {
      console.log(`${key}: ${value}`);
    });

    console.log("\n✓ Database seeding completed successfully.");
    console.log("Default credentials:");
    console.log("  Admin    -> admin@sparepartslk.com / Admin@123");
    console.log("  Customer -> nimal@example.com / Customer@123");
    console.log("  Customer -> sanjaya@example.com / Customer@123");

    process.exit(0);
  } catch (error) {
    console.error("\n✗ Seeding failed:", error.message);
    if (error.stack) {
      console.error(error.stack);
    }
    process.exit(1);
  } finally {
    try {
      await mongoose.disconnect();
    } catch (disconnectError) {
      // ignore disconnect error
    }
  }
};

seedAll();
