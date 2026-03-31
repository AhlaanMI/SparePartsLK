const sparePartService = require("../services/sparePartService");
const { successResponse, paginatedResponse } = require("../utils/response");

/**
 * Spare Part Controller
 *
 * Handles HTTP request/response cycle.
 * Delegates business logic to sparePartService.
 *
 * Responsibilities:
 * - Extract data from request (params, query, body)
 * - Call appropriate service method
 * - Format and send HTTP response
 * - Pass errors to error handling middleware
 */

/**
 * @desc    Get all spare parts with pagination and filters
 * @route   GET /api/v1/spare-parts
 * @access  Public
 */
const getAllSpareParts = async (req, res, next) => {
  try {
    // Controller extracts query params from HTTP request
    const result = await sparePartService.getAllSpareParts(req.query);

    // Controller formats HTTP response
    return paginatedResponse(res, 200, "Spare parts retrieved successfully", result);
  } catch (error) {
    // Controller passes errors to middleware
    next(error);
  }
};

/**
 * @desc    Get single spare part by ID
 * @route   GET /api/v1/spare-parts/:id
 * @access  Public
 */
const getSparePartById = async (req, res, next) => {
  try {
    const sparePart = await sparePartService.getSparePartById(req.params.id);
    return successResponse(res, 200, "Spare part retrieved successfully", sparePart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create new spare part
 * @route   POST /api/v1/spare-parts
 * @access  Private (Admin)
 */
const createSparePart = async (req, res, next) => {
  try {
    const sparePart = await sparePartService.createSparePart(req.body);
    return successResponse(res, 201, "Spare part created successfully", sparePart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update spare part by ID
 * @route   PUT /api/v1/spare-parts/:id
 * @access  Private (Admin)
 */
const updateSparePart = async (req, res, next) => {
  try {
    const sparePart = await sparePartService.updateSparePart(req.params.id, req.body);
    return successResponse(res, 200, "Spare part updated successfully", sparePart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Delete spare part by ID
 * @route   DELETE /api/v1/spare-parts/:id
 * @access  Private (Admin)
 */
const deleteSparePart = async (req, res, next) => {
  try {
    await sparePartService.deleteSparePart(req.params.id);
    return successResponse(res, 200, "Spare part deleted successfully", null);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find parts by vehicle
 * @route   GET /api/v1/spare-parts/vehicle/:brand/:model/:year
 * @access  Public
 */
const findByVehicle = async (req, res, next) => {
  try {
    const { brand, model, year } = req.params;
    const spareParts = await sparePartService.findByVehicle(brand, model, year);
    return successResponse(
      res,
      200,
      `Found ${spareParts.length} parts for ${brand} ${model} ${year}`,
      spareParts
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Find compatible spare parts (advanced)
 * @route   POST /api/v1/spare-parts/compatibility
 * @access  Public
 *
 * @body    { vehicleBrand, vehicleModel, vehicleYear }
 * @query   page, limit, category, minPrice, maxPrice, inStockOnly, sortBy, sortOrder
 */
const findCompatibleParts = async (req, res, next) => {
  try {
    const { vehicleBrand, vehicleModel, vehicleYear } = req.body;

    const result = await sparePartService.findCompatibleParts(
      { vehicleBrand, vehicleModel, vehicleYear },
      req.query
    );

    return res.status(200).json({
      success: true,
      message: `Found ${result.pagination.totalItems} compatible parts for ${vehicleBrand} ${vehicleModel} ${vehicleYear}`,
      vehicle: result.vehicle,
      data: result.data,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update stock quantity
 * @route   PATCH /api/v1/spare-parts/:id/stock
 * @access  Private (Admin)
 */
const updateStock = async (req, res, next) => {
  try {
    const { quantity } = req.body;
    const sparePart = await sparePartService.updateStock(req.params.id, quantity);
    return successResponse(res, 200, "Stock updated successfully", sparePart);
  } catch (error) {
    next(error);
  }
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
