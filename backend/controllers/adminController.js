const Order = require("../models/Order");
const Product = require("../models/Product");
const SparePart = require("../models/SparePart");
const User = require("../models/User");
const Category = require("../models/Category");
const { successResponse } = require("../utils/response");
const { ORDER_STATUS } = require("../utils/constants");
const ApiError = require("../utils/ApiError");
const mongoose = require("mongoose");
const logger = require("../utils/logger");

/**
 * Admin Dashboard Controller
 *
 * Provides comprehensive analytics and management capabilities for admin users.
 */

// Helper function to escape regex
const escapeRegex = (string) => {
  if (!string || typeof string !== 'string') return '';
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

// Helper function to validate date
const validateDate = (dateString, paramName) => {
  if (!dateString) return null;
  const date = new Date(dateString);
  if (isNaN(date.getTime())) {
    throw ApiError.badRequest(`Invalid ${paramName} format. Use ISO 8601 format (YYYY-MM-DD).`);
  }
  return date;
};

// ============================================================================
// DASHBOARD ANALYTICS
// ============================================================================

/**
 * @desc    Get dashboard overview statistics
 * @route   GET /api/v1/admin/dashboard/overview
 * @access  Private/Admin
 */
exports.getDashboardOverview = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;

    // Validate and parse dates
    const start = validateDate(startDate, 'startDate');
    const end = validateDate(endDate, 'endDate');

    // Set end of day for inclusive range
    if (end) {
      end.setHours(23, 59, 59, 999);
    }

    // Validate date range
    if (start && end && start > end) {
      throw ApiError.badRequest('startDate must be before endDate');
    }

    // Date filter
    const dateFilter = {};
    if (start || end) {
      dateFilter.createdAt = {};
      if (start) dateFilter.createdAt.$gte = start;
      if (end) dateFilter.createdAt.$lte = end;
    }

    // Execute queries in parallel for better performance
    const [
      totalOrders,
      totalRevenue,
      totalUsers,
      totalProducts,
      pendingOrders,
      recentOrders,
      topProducts,
      ordersByStatus,
      revenueByDay,
    ] = await Promise.all([
      // Total orders
      Order.countDocuments(dateFilter),

      // Total revenue
      Order.aggregate([
        { $match: { ...dateFilter, status: { $ne: ORDER_STATUS.CANCELLED } } },
        { $group: { _id: null, total: { $sum: "$totalAmount" } } },
      ]),

      // Total users
      User.countDocuments({ role: "customer" }),

      // Total products
      SparePart.countDocuments(),

      // Pending orders
      Order.countDocuments({ status: ORDER_STATUS.PENDING }),

      // Recent orders
      Order.find()
        .sort({ createdAt: -1 })
        .limit(10)
        .populate("user", "name email")
        .select("orderNumber totalAmount status createdAt"),

      // Top selling products
      Order.aggregate([
        { $match: { status: { $ne: ORDER_STATUS.CANCELLED } } },
        { $unwind: "$items" },
        {
          $group: {
            _id: "$items.product",
            totalSold: { $sum: "$items.quantity" },
            revenue: {
              $sum: { $multiply: ["$items.price", "$items.quantity"] },
            },
          },
        },
        { $sort: { totalSold: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "spareparts",
            localField: "_id",
            foreignField: "_id",
            as: "product",
          },
        },
        { $unwind: "$product" },
        {
          $project: {
            name: "$product.name",
            totalSold: 1,
            revenue: 1,
            image: { $arrayElemAt: ["$product.images.url", 0] },
          },
        },
      ]),

      // Orders by status
      Order.aggregate([
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
          },
        },
      ]),

      // Revenue by day (last 30 days)
      Order.aggregate([
        {
          $match: {
            createdAt: {
              $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            },
            status: { $ne: ORDER_STATUS.CANCELLED },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
            revenue: { $sum: "$totalAmount" },
            orders: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const data = {
      stats: {
        totalOrders,
        totalRevenue: totalRevenue[0]?.total || 0,
        totalUsers,
        totalProducts,
        pendingOrders,
      },
      recentOrders,
      topProducts,
      ordersByStatus: ordersByStatus.reduce((acc, item) => {
        acc[item._id] = item.count;
        return acc;
      }, {}),
      revenueChart: revenueByDay,
    };

    successResponse(res, data, 200, "Dashboard data retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get sales analytics
 * @route   GET /api/v1/admin/dashboard/sales
 * @access  Private/Admin
 */
exports.getSalesAnalytics = async (req, res, next) => {
  try {
    const { period = "30days", startDate, endDate } = req.query;

    let dateFilter = {};
    if (startDate && endDate) {
      dateFilter = {
        createdAt: {
          $gte: new Date(startDate),
          $lte: new Date(endDate),
        },
      };
    } else {
      const days = period === "7days" ? 7 : period === "90days" ? 90 : 30;
      dateFilter = {
        createdAt: { $gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) },
      };
    }

    const [salesData, productPerformance, categoryPerformance] =
      await Promise.all([
        // Sales over time
        Order.aggregate([
          {
            $match: { ...dateFilter, status: { $ne: ORDER_STATUS.CANCELLED } },
          },
          {
            $group: {
              _id: {
                $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
              },
              totalSales: { $sum: "$totalAmount" },
              orderCount: { $sum: 1 },
              avgOrderValue: { $avg: "$totalAmount" },
            },
          },
          { $sort: { _id: 1 } },
        ]),

        // Product performance
        Order.aggregate([
          {
            $match: { ...dateFilter, status: { $ne: ORDER_STATUS.CANCELLED } },
          },
          { $unwind: "$items" },
          {
            $group: {
              _id: "$items.product",
              quantity: { $sum: "$items.quantity" },
              revenue: {
                $sum: { $multiply: ["$items.price", "$items.quantity"] },
              },
              orders: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1 } },
          { $limit: 20 },
          {
            $lookup: {
              from: "spareparts",
              localField: "_id",
              foreignField: "_id",
              as: "product",
            },
          },
          { $unwind: "$product" },
          {
            $project: {
              name: "$product.name",
              quantity: 1,
              revenue: 1,
              orders: 1,
              avgPrice: { $divide: ["$revenue", "$quantity"] },
            },
          },
        ]),

        // Category performance
        Order.aggregate([
          {
            $match: { ...dateFilter, status: { $ne: ORDER_STATUS.CANCELLED } },
          },
          { $unwind: "$items" },
          {
            $lookup: {
              from: "spareparts",
              localField: "items.product",
              foreignField: "_id",
              as: "product",
            },
          },
          { $unwind: "$product" },
          {
            $group: {
              _id: "$product.category",
              revenue: {
                $sum: { $multiply: ["$items.price", "$items.quantity"] },
              },
              quantity: { $sum: "$items.quantity" },
              orders: { $sum: 1 },
            },
          },
          { $sort: { revenue: -1 } },
          {
            $lookup: {
              from: "categories",
              localField: "_id",
              foreignField: "_id",
              as: "category",
            },
          },
          { $unwind: "$category" },
          {
            $project: {
              name: "$category.name",
              revenue: 1,
              quantity: 1,
              orders: 1,
            },
          },
        ]),
      ]);

    const data = {
      salesOverTime: salesData,
      productPerformance,
      categoryPerformance,
      summary: {
        totalRevenue: salesData.reduce((sum, day) => sum + day.totalSales, 0),
        totalOrders: salesData.reduce((sum, day) => sum + day.orderCount, 0),
        avgOrderValue:
          salesData.reduce((sum, day) => sum + day.avgOrderValue, 0) /
          (salesData.length || 1),
      },
    };

    successResponse(res, data, 200, "Sales analytics retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user analytics
 * @route   GET /api/v1/admin/dashboard/users
 * @access  Private/Admin
 */
exports.getUserAnalytics = async (req, res, next) => {
  try {
    const [
      totalUsers,
      newUsersThisMonth,
      activeUsers,
      topCustomers,
      userGrowth,
    ] = await Promise.all([
      // Total users
      User.countDocuments({ role: "customer" }),

      // New users this month
      User.countDocuments({
        role: "customer",
        createdAt: {
          $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
        },
      }),

      // Active users (placed order in last 30 days)
      Order.distinct("user", {
        createdAt: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) },
      }).then((ids) => ids.length),

      // Top customers by order value
      Order.aggregate([
        { $match: { status: { $ne: ORDER_STATUS.CANCELLED } } },
        {
          $group: {
            _id: "$user",
            totalSpent: { $sum: "$totalAmount" },
            orderCount: { $sum: 1 },
          },
        },
        { $sort: { totalSpent: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "users",
            localField: "_id",
            foreignField: "_id",
            as: "user",
          },
        },
        { $unwind: "$user" },
        {
          $project: {
            name: "$user.name",
            email: "$user.email",
            totalSpent: 1,
            orderCount: 1,
            avgOrderValue: { $divide: ["$totalSpent", "$orderCount"] },
          },
        },
      ]),

      // User growth (last 12 months)
      User.aggregate([
        {
          $match: {
            role: "customer",
            createdAt: {
              $gte: new Date(Date.now() - 365 * 24 * 60 * 60 * 1000),
            },
          },
        },
        {
          $group: {
            _id: { $dateToString: { format: "%Y-%m", date: "$createdAt" } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const data = {
      stats: {
        totalUsers,
        newUsersThisMonth,
        activeUsers,
      },
      topCustomers,
      userGrowth,
    };

    successResponse(res, data, 200, "User analytics retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get inventory analytics
 * @route   GET /api/v1/admin/dashboard/inventory
 * @access  Private/Admin
 */
exports.getInventoryAnalytics = async (req, res, next) => {
  try {
    const [
      totalProducts,
      lowStockProducts,
      outOfStockProducts,
      categoryDistribution,
      stockValue,
    ] = await Promise.all([
      // Total products
      SparePart.countDocuments(),

      // Low stock products (stock < 10)
      SparePart.find({ stock: { $lt: 10, $gt: 0 } })
        .select("name stock price")
        .limit(20),

      // Out of stock products
      SparePart.find({ stock: 0 }).select("name price").limit(20),

      // Category distribution
      SparePart.aggregate([
        {
          $group: {
            _id: "$category",
            count: { $sum: 1 },
            totalStock: { $sum: "$stock" },
          },
        },
        {
          $lookup: {
            from: "categories",
            localField: "_id",
            foreignField: "_id",
            as: "category",
          },
        },
        { $unwind: "$category" },
        {
          $project: {
            name: "$category.name",
            count: 1,
            totalStock: 1,
          },
        },
        { $sort: { count: -1 } },
      ]),

      // Total stock value
      SparePart.aggregate([
        {
          $group: {
            _id: null,
            totalValue: { $sum: { $multiply: ["$price", "$stock"] } },
          },
        },
      ]),
    ]);

    const data = {
      stats: {
        totalProducts,
        lowStockCount: lowStockProducts.length,
        outOfStockCount: outOfStockProducts.length,
        totalStockValue: stockValue[0]?.totalValue || 0,
      },
      lowStockProducts,
      outOfStockProducts,
      categoryDistribution,
    };

    successResponse(
      res,
      data,
      200,
      "Inventory analytics retrieved successfully",
    );
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// PRODUCT MANAGEMENT
// ============================================================================

/**
 * @desc    Get all products with admin view (includes inactive)
 * @route   GET /api/v1/admin/products
 * @access  Private/Admin
 */
exports.getAllProducts = async (req, res, next) => {
  try {
    // Validate and parse pagination
    let page = parseInt(req.query.page, 10) || 1;
    let limit = parseInt(req.query.limit, 10) || 20;

    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > 100) limit = 100; // Cap at 100

    const search = req.query.search;
    const category = req.query.category;
    const status = req.query.status;

    // Validate sortBy
    const allowedSortFields = ["createdAt", "updatedAt", "name", "price", "stock", "partNumber"];
    const sortBy = allowedSortFields.includes(req.query.sortBy) ? req.query.sortBy : "createdAt";
    
    const order = ["asc", "desc"].includes(req.query.order?.toLowerCase()) 
      ? req.query.order.toLowerCase() 
      : "desc";

    const filter = {};

    if (search) {
      // Escape regex special characters and limit length
      const escapedSearch = escapeRegex(search);
      if (escapedSearch.length > 100) {
        throw ApiError.badRequest('Search query too long (max 100 characters)');
      }
      
      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { partNumber: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    if (category) filter.category = category;
    if (status) filter.status = status;

    const sortOrder = order === "asc" ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };

    const [products, total] = await Promise.all([
      SparePart.find(filter)
        .populate("category", "name")
        .sort(sortOptions)
        .limit(limit)
        .skip((page - 1) * limit)
        .lean(),
      SparePart.countDocuments(filter),
    ]);

    const data = {
      products,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    successResponse(res, data, 200, "Products retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Bulk update products
 * @route   PUT /api/v1/admin/products/bulk
 * @access  Private/Admin
 */
exports.bulkUpdateProducts = async (req, res, next) => {
  try {
    const { productIds, updates } = req.body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      throw ApiError.badRequest("Product IDs array is required");
    }

    const result = await SparePart.updateMany(
      { _id: { $in: productIds } },
      { $set: updates },
    );

    successResponse(
      res,
      { modifiedCount: result.modifiedCount },
      200,
      `${result.modifiedCount} products updated successfully`,
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Bulk delete products
 * @route   DELETE /api/v1/admin/products/bulk
 * @access  Private/Admin
 */
exports.bulkDeleteProducts = async (req, res, next) => {
  try {
    const { productIds } = req.body;

    if (!productIds || !Array.isArray(productIds) || productIds.length === 0) {
      throw ApiError.badRequest("Product IDs array is required");
    }

    const result = await SparePart.deleteMany({ _id: { $in: productIds } });

    successResponse(
      res,
      { deletedCount: result.deletedCount },
      200,
      `${result.deletedCount} products deleted successfully`,
    );
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// ORDER MANAGEMENT
// ============================================================================

/**
 * @desc    Get order details with full information
 * @route   GET /api/v1/admin/orders/:id
 * @access  Private/Admin
 */
exports.getOrderDetails = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate("user", "name email phone")
      .populate("items.product", "name images partNumber")
      .lean();

    if (!order) {
      throw ApiError.notFound("Order not found");
    }

    successResponse(res, order, 200, "Order retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Bulk update order status
 * @route   PUT /api/v1/admin/orders/bulk-status
 * @access  Private/Admin
 */
exports.bulkUpdateOrderStatus = async (req, res, next) => {
  try {
    const { orderIds, status } = req.body;

    if (!orderIds || !Array.isArray(orderIds) || orderIds.length === 0) {
      throw ApiError.badRequest("Order IDs array is required");
    }

    if (!Object.values(ORDER_STATUS).includes(status)) {
      throw ApiError.badRequest("Invalid order status");
    }

    const result = await Order.updateMany(
      { _id: { $in: orderIds } },
      {
        $set: { status },
        $push: {
          statusHistory: {
            status,
            updatedBy: req.user._id,
            timestamp: new Date(),
          },
        },
      },
    );

    successResponse(
      res,
      { modifiedCount: result.modifiedCount },
      200,
      `${result.modifiedCount} orders updated to ${status}`,
    );
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// CATEGORY MANAGEMENT
// ============================================================================

/**
 * @desc    Get category with product count
 * @route   GET /api/v1/admin/categories/detailed
 * @access  Private/Admin
 */
exports.getCategoriesDetailed = async (req, res, next) => {
  try {
    const categories = await Category.aggregate([
      {
        $lookup: {
          from: "spareparts",
          localField: "_id",
          foreignField: "category",
          as: "products",
        },
      },
      {
        $project: {
          name: 1,
          description: 1,
          parent: 1,
          isActive: 1,
          productCount: { $size: "$products" },
          createdAt: 1,
        },
      },
      { $sort: { name: 1 } },
    ]);

    successResponse(res, categories, 200, "Categories retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Reorder categories
 * @route   PUT /api/v1/admin/categories/reorder
 * @access  Private/Admin
 */
exports.reorderCategories = async (req, res, next) => {
  try {
    const { categoryOrder } = req.body; // Array of { id, order }

    if (!categoryOrder || !Array.isArray(categoryOrder)) {
      throw ApiError.badRequest("Category order array is required");
    }

    const bulkOps = categoryOrder.map((item) => ({
      updateOne: {
        filter: { _id: item.id },
        update: { $set: { order: item.order } },
      },
    }));

    await Category.bulkWrite(bulkOps);

    successResponse(res, null, 200, "Categories reordered successfully");
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// USER MANAGEMENT
// ============================================================================

/**
 * @desc    Get all users with filters
 * @route   GET /api/v1/admin/users
 * @access  Private/Admin
 */
exports.getAllUsers = async (req, res, next) => {
  try {
    // Validate and parse pagination
    let page = parseInt(req.query.page, 10) || 1;
    let limit = parseInt(req.query.limit, 10) || 20;

    if (page < 1) page = 1;
    if (limit < 1) limit = 1;
    if (limit > 100) limit = 100; // Cap at 100

    const search = req.query.search;
    const role = req.query.role;
    const isActive = req.query.isActive;

    // Validate sortBy
    const allowedSortFields = ["createdAt", "updatedAt", "name", "email"];
    const sortBy = allowedSortFields.includes(req.query.sortBy) ? req.query.sortBy : "createdAt";
    
    const order = ["asc", "desc"].includes(req.query.order?.toLowerCase()) 
      ? req.query.order.toLowerCase() 
      : "desc";

    const filter = {};

    if (search) {
      // Escape regex special characters and limit length
      const escapedSearch = escapeRegex(search);
      if (escapedSearch.length > 100) {
        throw ApiError.badRequest('Search query too long (max 100 characters)');
      }

      filter.$or = [
        { name: { $regex: escapedSearch, $options: "i" } },
        { email: { $regex: escapedSearch, $options: "i" } },
      ];
    }

    if (role) filter.role = role;
    if (isActive !== undefined) filter.isActive = isActive === "true";

    const sortOrder = order === "asc" ? 1 : -1;
    const sortOptions = { [sortBy]: sortOrder };

    const [users, total] = await Promise.all([
      User.find(filter)
        .select("-password")
        .sort(sortOptions)
        .limit(limit)
        .skip((page - 1) * limit)
        .lean(),
      User.countDocuments(filter),
    ]);

    const data = {
      users,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    };

    successResponse(res, data, 200, "Users retrieved successfully");
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user status (activate/deactivate)
 * @route   PUT /api/v1/admin/users/:id/status
 * @access  Private/Admin
 */
exports.updateUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { isActive },
      { new: true },
    ).select("-password");

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    successResponse(
      res,
      user,
      200,
      `User ${isActive ? "activated" : "deactivated"} successfully`,
    );
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update user role
 * @route   PUT /api/v1/admin/users/:id/role
 * @access  Private/Admin
 */
exports.updateUserRole = async (req, res, next) => {
  try {
    const { role } = req.body;

    if (!["admin", "customer"].includes(role)) {
      throw ApiError.badRequest("Invalid role");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { role },
      { new: true },
    ).select("-password");

    if (!user) {
      throw ApiError.notFound("User not found");
    }

    successResponse(res, user, 200, `User role updated to ${role}`);
  } catch (error) {
    next(error);
  }
};
