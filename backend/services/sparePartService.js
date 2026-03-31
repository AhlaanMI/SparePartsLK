const SparePart = require("../models/SparePart");
const ApiError = require("../utils/ApiError");

/**
 * Spare Part Service
 *
 * Contains all business logic for spare part operations.
 * Controllers call these methods - they never access models directly.
 *
 * Responsibilities:
 * - Data validation beyond schema validation
 * - Business rules enforcement
 * - Database operations via Mongoose
 * - Error transformation to ApiError
 */

/**
 * Get all spare parts with pagination, filtering, and search
 */
const getAllSpareParts = async (queryParams) => {
  const {
    page = 1,
    limit = 10,
    search,
    vehicleBrand,
    vehicleModel,
    vehicleYear,
    category,
    brand,
    minPrice,
    maxPrice,
    inStock,
    isFeatured,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = queryParams;

  // Build filter object
  const filter = {};

  // Text search
  if (search) {
    filter.$text = { $search: search };
  }

  // Vehicle filtering
  if (vehicleBrand) {
    filter.vehicleBrand = new RegExp(vehicleBrand, "i");
  }
  if (vehicleModel) {
    filter.vehicleModel = new RegExp(vehicleModel, "i");
  }
  if (vehicleYear) {
    const year = parseInt(vehicleYear, 10);
    filter["vehicleYearRange.from"] = { $lte: year };
    filter["vehicleYearRange.to"] = { $gte: year };
  }

  // Category and brand filtering
  if (category) {
    filter.category = category;
  }
  if (brand) {
    filter.brand = new RegExp(brand, "i");
  }

  // Price range filtering
  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = parseFloat(minPrice);
    if (maxPrice !== undefined) filter.price.$lte = parseFloat(maxPrice);
  }

  // Stock filtering
  if (inStock === "true") {
    filter.stock = { $gt: 0 };
  }

  // Featured filtering
  if (isFeatured === "true") {
    filter.isFeatured = true;
  }

  // Pagination
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  // Sorting
  const sortOptions = {};
  sortOptions[sortBy] = sortOrder === "asc" ? 1 : -1;

  // Execute query with pagination
  const [spareParts, totalCount] = await Promise.all([
    SparePart.find(filter)
      .sort(sortOptions)
      .skip(skip)
      .limit(limitNum)
      .populate("category", "name slug"),
    SparePart.countDocuments(filter),
  ]);

  return {
    data: spareParts,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      totalItems: totalCount,
      itemsPerPage: limitNum,
      hasNextPage: pageNum < Math.ceil(totalCount / limitNum),
      hasPrevPage: pageNum > 1,
    },
  };
};

/**
 * Get spare part by ID
 */
const getSparePartById = async (id) => {
  const sparePart = await SparePart.findById(id).populate("category", "name slug");

  if (!sparePart) {
    throw ApiError.notFound(`Spare part not found with ID: ${id}`);
  }

  return sparePart;
};

/**
 * Create new spare part
 */
const createSparePart = async (sparePartData) => {
  // Check for duplicate SKU
  const existingSku = await SparePart.findOne({ sku: sparePartData.sku.toUpperCase() });
  if (existingSku) {
    throw ApiError.conflict(`SKU '${sparePartData.sku}' already exists`);
  }

  const sparePart = new SparePart(sparePartData);
  await sparePart.save();

  return sparePart;
};

/**
 * Update spare part by ID
 */
const updateSparePart = async (id, updateData) => {
  // If SKU is being updated, check for duplicates
  if (updateData.sku) {
    const existingSku = await SparePart.findOne({
      sku: updateData.sku.toUpperCase(),
      _id: { $ne: id },
    });
    if (existingSku) {
      throw ApiError.conflict(`SKU '${updateData.sku}' already exists`);
    }
  }

  const sparePart = await SparePart.findByIdAndUpdate(
    id,
    { $set: updateData },
    { new: true, runValidators: true }
  ).populate("category", "name slug");

  if (!sparePart) {
    throw ApiError.notFound(`Spare part not found with ID: ${id}`);
  }

  return sparePart;
};

/**
 * Delete spare part by ID
 */
const deleteSparePart = async (id) => {
  const sparePart = await SparePart.findByIdAndDelete(id);

  if (!sparePart) {
    throw ApiError.notFound(`Spare part not found with ID: ${id}`);
  }

  return sparePart;
};

/**
 * Find parts by vehicle compatibility
 */
const findByVehicle = async (vehicleBrand, vehicleModel, year) => {
  return SparePart.findByVehicle(vehicleBrand, vehicleModel, parseInt(year, 10)).populate(
    "category",
    "name slug"
  );
};

/**
 * Find compatible spare parts with advanced options
 * Optimized for fast searching
 */
const findCompatibleParts = async (vehicleDetails, options = {}) => {
  const { vehicleBrand, vehicleModel, vehicleYear } = vehicleDetails;
  const {
    page = 1,
    limit = 20,
    category,
    minPrice,
    maxPrice,
    inStockOnly = true,
    sortBy = "name",
    sortOrder = "asc",
  } = options;

  const year = parseInt(vehicleYear, 10);
  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  // Build query for counting
  const countQuery = {
    vehicleBrand: new RegExp(`^${escapeRegex(vehicleBrand)}$`, "i"),
    vehicleModel: new RegExp(`^${escapeRegex(vehicleModel)}$`, "i"),
    "vehicleYearRange.from": { $lte: year },
    "vehicleYearRange.to": { $gte: year },
  };

  if (inStockOnly) {
    countQuery.stock = { $gt: 0 };
  }
  if (category) {
    countQuery.category = category;
  }
  if (minPrice !== undefined) {
    countQuery.price = { ...countQuery.price, $gte: parseFloat(minPrice) };
  }
  if (maxPrice !== undefined) {
    countQuery.price = { ...countQuery.price, $lte: parseFloat(maxPrice) };
  }

  // Execute optimized query
  const [spareParts, totalCount] = await Promise.all([
    SparePart.findCompatible(vehicleBrand, vehicleModel, year, {
      inStockOnly,
      category,
      minPrice: minPrice ? parseFloat(minPrice) : null,
      maxPrice: maxPrice ? parseFloat(maxPrice) : null,
      limit: limitNum,
      skip,
      sortBy,
      sortOrder: sortOrder === "asc" ? 1 : -1,
    }),
    SparePart.countDocuments(countQuery),
  ]);

  return {
    vehicle: {
      brand: vehicleBrand,
      model: vehicleModel,
      year,
    },
    data: spareParts,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      totalItems: totalCount,
      itemsPerPage: limitNum,
      hasNextPage: pageNum < Math.ceil(totalCount / limitNum),
      hasPrevPage: pageNum > 1,
    },
  };
};

// Helper to escape regex special characters
const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Update stock quantity
 */
const updateStock = async (id, quantity) => {
  const sparePart = await SparePart.findById(id);

  if (!sparePart) {
    throw ApiError.notFound(`Spare part not found with ID: ${id}`);
  }

  const newStock = sparePart.stock + quantity;
  if (newStock < 0) {
    throw ApiError.badRequest(`Insufficient stock. Available: ${sparePart.stock}`);
  }

  sparePart.stock = newStock;
  await sparePart.save();

  return sparePart;
};

module.exports = {
  getAllSpareParts,
  getSparePartById,
  createSparePart,
  updateSparePart,
  deleteSparePart,
  findByVehicle,
  findCompatibleParts,
  updateStock,
};
