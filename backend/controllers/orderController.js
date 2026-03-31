const orderService = require("../services/orderService");
const { successResponse, paginatedResponse } = require("../utils/response");
const { ROLES } = require("../utils/constants");

/**
 * Order Controller
 *
 * Handles HTTP requests for order management.
 */

/**
 * @desc    Create order from cart
 * @route   POST /api/v1/orders
 * @access  Private
 */
const createOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrderFromCart(req.user._id, req.body);

    return successResponse(res, 201, "Order placed successfully", {
      order,
      message: `Your order #${order.orderNumber} has been placed.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Create order directly (without cart)
 * @route   POST /api/v1/orders/direct
 * @access  Private
 */
const createDirectOrder = async (req, res, next) => {
  try {
    const order = await orderService.createOrder(req.user._id, req.body);

    return successResponse(res, 201, "Order placed successfully", {
      order,
      message: `Your order #${order.orderNumber} has been placed.`,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get user's order history
 * @route   GET /api/v1/orders
 * @access  Private
 */
const getMyOrders = async (req, res, next) => {
  try {
    const result = await orderService.getUserOrders(req.user._id, req.query);

    return paginatedResponse(res, 200, "Orders retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get order by ID
 * @route   GET /api/v1/orders/:id
 * @access  Private
 */
const getOrder = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === ROLES.ADMIN;
    const order = await orderService.getOrderById(req.params.id, req.user._id, isAdmin);

    return successResponse(res, 200, "Order retrieved successfully", order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get order by order number
 * @route   GET /api/v1/orders/number/:orderNumber
 * @access  Private
 */
const getOrderByNumber = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === ROLES.ADMIN;
    const order = await orderService.getOrderByNumber(
      req.params.orderNumber,
      req.user._id,
      isAdmin
    );

    return successResponse(res, 200, "Order retrieved successfully", order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Cancel order (customer)
 * @route   POST /api/v1/orders/:id/cancel
 * @access  Private
 */
const cancelOrder = async (req, res, next) => {
  try {
    const { reason } = req.body;
    const order = await orderService.cancelOrder(req.params.id, req.user._id, reason);

    return successResponse(res, 200, "Order cancelled successfully", order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update order status (admin)
 * @route   PUT /api/v1/orders/:id/status
 * @access  Private (Admin)
 */
const updateOrderStatus = async (req, res, next) => {
  try {
    const { status, note, trackingInfo } = req.body;

    const order = await orderService.updateOrderStatus(
      req.params.id,
      { status, note, trackingInfo },
      req.user._id
    );

    return successResponse(res, 200, `Order status updated to "${status}"`, order);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get all orders (admin)
 * @route   GET /api/v1/orders/admin/all
 * @access  Private (Admin)
 */
const getAllOrders = async (req, res, next) => {
  try {
    const result = await orderService.getAllOrders(req.query);

    return paginatedResponse(res, 200, "Orders retrieved successfully", result);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Get order statistics (admin)
 * @route   GET /api/v1/orders/admin/stats
 * @access  Private (Admin)
 */
const getOrderStats = async (req, res, next) => {
  try {
    const { startDate, endDate } = req.query;
    const stats = await orderService.getOrderStats(startDate, endDate);

    return successResponse(res, 200, "Statistics retrieved successfully", stats);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createOrder,
  createDirectOrder,
  getMyOrders,
  getOrder,
  getOrderByNumber,
  cancelOrder,
  updateOrderStatus,
  getAllOrders,
  getOrderStats,
};
