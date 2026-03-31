/**
 * Models Index
 * Central export for all Mongoose models
 */
const User = require("./User");
const Product = require("./Product");
const Category = require("./Category");
const Order = require("./Order");
const Cart = require("./Cart");
const Review = require("./Review");
const VehicleCompatibility = require("./VehicleCompatibility");
const RefreshToken = require("./RefreshToken");
const SparePart = require("./SparePart");

module.exports = {
  User,
  Product,
  Category,
  Order,
  Cart,
  Review,
  VehicleCompatibility,
  RefreshToken,
  SparePart,
};
