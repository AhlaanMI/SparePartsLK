const mongoose = require("mongoose");
const { VEHICLE_TYPES } = require("../utils/constants");

/**
 * VehicleCompatibility Schema
 *
 * Design Decision: Separate collection instead of embedded documents
 * - Allows reuse across multiple products (many-to-many relationship)
 * - Enables efficient querying for "find all parts for Toyota Corolla 2020"
 * - Reduces data duplication when same vehicle fits multiple parts
 * - Easier to maintain vehicle database independently
 */
const vehicleCompatibilitySchema = new mongoose.Schema(
  {
    make: {
      type: String,
      required: [true, "Vehicle make is required"],
      trim: true,
      maxlength: 50,
      // Examples: Toyota, Honda, Nissan, Suzuki, Mitsubishi
    },
    model: {
      type: String,
      required: [true, "Vehicle model is required"],
      trim: true,
      maxlength: 50,
      // Examples: Corolla, Civic, Sunny, Swift, Lancer
    },
    yearStart: {
      type: Number,
      required: [true, "Start year is required"],
      min: 1900,
      max: 2100,
    },
    yearEnd: {
      type: Number,
      required: [true, "End year is required"],
      min: 1900,
      max: 2100,
      validate: {
        validator: function (value) {
          return value >= this.yearStart;
        },
        message: "End year must be greater than or equal to start year",
      },
    },
    vehicleType: {
      type: String,
      enum: VEHICLE_TYPES,
      required: [true, "Vehicle type is required"],
    },
    engineType: {
      type: String,
      trim: true,
      maxlength: 50,
      // Examples: 1.5L Petrol, 2.0L Diesel, Hybrid
    },
    bodyStyle: {
      type: String,
      trim: true,
      maxlength: 50,
      // Examples: Sedan, Hatchback, Station Wagon
    },
  },
  { timestamps: true },
);

// Compound index for efficient vehicle lookups
// Optimizes queries like "find parts for Toyota Corolla 2020"
vehicleCompatibilitySchema.index({
  make: 1,
  model: 1,
  yearStart: 1,
  yearEnd: 1,
});

// Text index for search functionality
vehicleCompatibilitySchema.index({ make: "text", model: "text" });

// Unique constraint to prevent duplicate vehicle entries
vehicleCompatibilitySchema.index(
  { make: 1, model: 1, yearStart: 1, yearEnd: 1, vehicleType: 1 },
  { unique: true },
);

// Static method to find vehicles compatible with a specific year
vehicleCompatibilitySchema.statics.findByYear = function (make, model, year) {
  return this.find({
    make: new RegExp(make, "i"),
    model: new RegExp(model, "i"),
    yearStart: { $lte: year },
    yearEnd: { $gte: year },
  });
};

module.exports = mongoose.model(
  "VehicleCompatibility",
  vehicleCompatibilitySchema,
);
