const mongoose = require("mongoose");
const Order = require("../models/Order");
const Cart = require("../models/Cart");
const SparePart = require("../models/SparePart");
const ApiError = require("../utils/ApiError");
const { ORDER_STATUS, PAYMENT_STATUS } = require("../utils/constants");

/**
 * Order Service
 *
 * Handles order processing with inventory management.
 * Uses MongoDB transactions to ensure data consistency.
 */

/**
 * Create order from cart
 * Uses transaction to ensure inventory consistency
 */
const createOrderFromCart = async (userId, orderData) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { shippingAddress, paymentMethod, customerNotes } = orderData;

    // 1. Get user's cart
    const cart = await Cart.findOne({ user: userId })
      .populate("items.product")
      .session(session);

    if (!cart || cart.items.length === 0) {
      throw ApiError.badRequest("Cart is empty");
    }

    // 2. Validate stock and build order items
    const orderItems = [];
    let subtotal = 0;

    for (const cartItem of cart.items) {
      const product = await SparePart.findById(cartItem.product._id).session(session);

      if (!product) {
        throw ApiError.notFound(`Product "${cartItem.product.name}" no longer exists`);
      }

      if (product.stock < cartItem.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${cartItem.quantity}`
        );
      }

      // 3. Reduce inventory (within transaction)
      product.stock -= cartItem.quantity;
      product.soldCount = (product.soldCount || 0) + cartItem.quantity;
      await product.save({ session });

      // Build order item with snapshot
      const itemTotal = cartItem.priceAtAdd * cartItem.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        partNumber: product.sku,
        quantity: cartItem.quantity,
        price: cartItem.priceAtAdd,
        selectedVehicle: cartItem.selectedVehicle,
      });
    }

    // 4. Calculate totals
    const shippingCost = calculateShippingCost(shippingAddress, subtotal);
    const discount = cart.discountAmount || 0;
    const totalAmount = subtotal + shippingCost - discount;

    // 5. Create order
    const order = new Order({
      user: userId,
      items: orderItems,
      subtotal,
      shippingCost,
      discount,
      couponCode: cart.couponCode,
      totalAmount,
      shippingAddress,
      payment: {
        method: paymentMethod,
        status: PAYMENT_STATUS.PENDING,
      },
      status: ORDER_STATUS.PENDING,
      customerNotes,
      statusHistory: [
        {
          status: ORDER_STATUS.PENDING,
          note: "Order placed",
        },
      ],
    });

    await order.save({ session });

    // 6. Clear cart
    cart.items = [];
    cart.couponCode = undefined;
    cart.discountAmount = 0;
    await cart.save({ session });

    // 7. Commit transaction
    await session.commitTransaction();

    return order;
  } catch (error) {
    // Rollback on any error
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Create order directly (without cart)
 */
const createOrder = async (userId, orderData) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { items, shippingAddress, paymentMethod, customerNotes } = orderData;

    const orderItems = [];
    let subtotal = 0;

    // Validate and reserve stock
    for (const item of items) {
      const product = await SparePart.findById(item.productId).session(session);

      if (!product) {
        throw ApiError.notFound(`Product not found: ${item.productId}`);
      }

      if (product.stock < item.quantity) {
        throw ApiError.badRequest(
          `Insufficient stock for "${product.name}". Available: ${product.stock}`
        );
      }

      // Reduce stock
      product.stock -= item.quantity;
      product.soldCount = (product.soldCount || 0) + item.quantity;
      await product.save({ session });

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      orderItems.push({
        product: product._id,
        name: product.name,
        partNumber: product.sku,
        quantity: item.quantity,
        price: product.price,
        selectedVehicle: item.vehicleId,
      });
    }

    const shippingCost = calculateShippingCost(shippingAddress, subtotal);
    const totalAmount = subtotal + shippingCost;

    const order = new Order({
      user: userId,
      items: orderItems,
      subtotal,
      shippingCost,
      totalAmount,
      shippingAddress,
      payment: {
        method: paymentMethod,
        status: PAYMENT_STATUS.PENDING,
      },
      status: ORDER_STATUS.PENDING,
      customerNotes,
    });

    await order.save({ session });
    await session.commitTransaction();

    return order;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Update order status
 */
const updateOrderStatus = async (orderId, statusData, adminId) => {
  const { status, note, trackingInfo } = statusData;

  const order = await Order.findById(orderId);

  if (!order) {
    throw ApiError.notFound("Order not found");
  }

  // Validate status transition
  validateStatusTransition(order.status, status);

  // Update status
  order.status = status;
  order.statusHistory.push({
    status,
    note,
    updatedBy: adminId,
  });

  // Handle specific status updates
  switch (status) {
    case ORDER_STATUS.PROCESSING:
      // Order confirmed, nothing special needed
      break;

    case ORDER_STATUS.SHIPPED:
      order.tracking = {
        ...order.tracking,
        ...trackingInfo,
        shippedAt: new Date(),
      };
      break;

    case ORDER_STATUS.DELIVERED:
      order.tracking.deliveredAt = new Date();
      if (order.payment.method === "cash_on_delivery") {
        order.payment.status = PAYMENT_STATUS.COMPLETED;
        order.payment.paidAt = new Date();
      }
      break;

    case ORDER_STATUS.CANCELLED:
      await restoreInventory(order);
      order.cancellation = {
        reason: note,
        cancelledBy: adminId,
        cancelledAt: new Date(),
      };
      break;
  }

  await order.save();

  return order;
};

/**
 * Cancel order (customer initiated)
 */
const cancelOrder = async (orderId, userId, reason) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const order = await Order.findById(orderId).session(session);

    if (!order) {
      throw ApiError.notFound("Order not found");
    }

    // Check ownership
    if (order.user.toString() !== userId.toString()) {
      throw ApiError.forbidden("You can only cancel your own orders");
    }

    // Can only cancel pending or processing orders
    if (![ORDER_STATUS.PENDING, ORDER_STATUS.CONFIRMED].includes(order.status)) {
      throw ApiError.badRequest(
        `Cannot cancel order with status "${order.status}". Contact support.`
      );
    }

    // Restore inventory
    for (const item of order.items) {
      await SparePart.findByIdAndUpdate(
        item.product,
        { $inc: { stock: item.quantity, soldCount: -item.quantity } },
        { session }
      );
    }

    // Update order
    order.status = ORDER_STATUS.CANCELLED;
    order.statusHistory.push({
      status: ORDER_STATUS.CANCELLED,
      note: reason || "Cancelled by customer",
      updatedBy: userId,
    });
    order.cancellation = {
      reason: reason || "Customer requested cancellation",
      cancelledBy: userId,
      cancelledAt: new Date(),
    };

    await order.save({ session });
    await session.commitTransaction();

    return order;
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Get user's order history
 */
const getUserOrders = async (userId, queryParams) => {
  const {
    page = 1,
    limit = 10,
    status,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = queryParams;

  const filter = { user: userId };

  if (status) {
    filter.status = status;
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(50, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [orders, totalCount] = await Promise.all([
    Order.find(filter)
      .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limitNum)
      .populate("items.product", "name images")
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      totalItems: totalCount,
      itemsPerPage: limitNum,
    },
  };
};

/**
 * Get order by ID
 */
const getOrderById = async (orderId, userId, isAdmin = false) => {
  const order = await Order.findById(orderId)
    .populate("items.product", "name images sku")
    .populate("items.selectedVehicle", "make model yearStart yearEnd")
    .populate("user", "name email phone")
    .populate("statusHistory.updatedBy", "name");

  if (!order) {
    throw ApiError.notFound("Order not found");
  }

  // Check access
  if (!isAdmin && order.user._id.toString() !== userId.toString()) {
    throw ApiError.forbidden("Access denied");
  }

  return order;
};

/**
 * Get order by order number
 */
const getOrderByNumber = async (orderNumber, userId, isAdmin = false) => {
  const order = await Order.findOne({ orderNumber })
    .populate("items.product", "name images sku")
    .populate("user", "name email phone");

  if (!order) {
    throw ApiError.notFound("Order not found");
  }

  if (!isAdmin && order.user._id.toString() !== userId.toString()) {
    throw ApiError.forbidden("Access denied");
  }

  return order;
};

/**
 * Get all orders (admin)
 */
const getAllOrders = async (queryParams) => {
  const {
    page = 1,
    limit = 20,
    status,
    paymentStatus,
    startDate,
    endDate,
    search,
    sortBy = "createdAt",
    sortOrder = "desc",
  } = queryParams;

  const filter = {};

  if (status) filter.status = status;
  if (paymentStatus) filter["payment.status"] = paymentStatus;

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) filter.createdAt.$gte = new Date(startDate);
    if (endDate) filter.createdAt.$lte = new Date(endDate);
  }

  if (search) {
    filter.$or = [
      { orderNumber: new RegExp(search, "i") },
      { "shippingAddress.fullName": new RegExp(search, "i") },
      { "shippingAddress.phone": new RegExp(search, "i") },
    ];
  }

  const pageNum = Math.max(1, parseInt(page, 10));
  const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10)));
  const skip = (pageNum - 1) * limitNum;

  const [orders, totalCount] = await Promise.all([
    Order.find(filter)
      .sort({ [sortBy]: sortOrder === "asc" ? 1 : -1 })
      .skip(skip)
      .limit(limitNum)
      .populate("user", "name email")
      .lean(),
    Order.countDocuments(filter),
  ]);

  return {
    orders,
    pagination: {
      currentPage: pageNum,
      totalPages: Math.ceil(totalCount / limitNum),
      totalItems: totalCount,
      itemsPerPage: limitNum,
    },
  };
};

/**
 * Get order statistics
 */
const getOrderStats = async (startDate, endDate) => {
  const start = startDate ? new Date(startDate) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = endDate ? new Date(endDate) : new Date();

  const [stats, statusBreakdown, dailyOrders] = await Promise.all([
    // Overall stats
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: { $ne: ORDER_STATUS.CANCELLED },
        },
      },
      {
        $group: {
          _id: null,
          totalOrders: { $sum: 1 },
          totalRevenue: { $sum: "$totalAmount" },
          averageOrderValue: { $avg: "$totalAmount" },
          totalItems: { $sum: { $size: "$items" } },
        },
      },
    ]),
    // Status breakdown
    Order.aggregate([
      { $match: { createdAt: { $gte: start, $lte: end } } },
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]),
    // Daily orders
    Order.aggregate([
      {
        $match: {
          createdAt: { $gte: start, $lte: end },
          status: { $ne: ORDER_STATUS.CANCELLED },
        },
      },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt" } },
          orders: { $sum: 1 },
          revenue: { $sum: "$totalAmount" },
        },
      },
      { $sort: { _id: 1 } },
    ]),
  ]);

  return {
    summary: stats[0] || {
      totalOrders: 0,
      totalRevenue: 0,
      averageOrderValue: 0,
      totalItems: 0,
    },
    statusBreakdown: statusBreakdown.reduce((acc, { _id, count }) => {
      acc[_id] = count;
      return acc;
    }, {}),
    dailyOrders,
    period: { start, end },
  };
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Calculate shipping cost based on location and order value
 */
const calculateShippingCost = (address, subtotal) => {
  // Free shipping for orders over Rs. 10,000
  if (subtotal >= 10000) return 0;

  // Base shipping costs by district (Sri Lanka)
  const districtCosts = {
    colombo: 200,
    gampaha: 250,
    kalutara: 300,
    // Add more districts...
    default: 350,
  };

  const district = address.district?.toLowerCase() || "default";
  return districtCosts[district] || districtCosts.default;
};

/**
 * Validate order status transition
 */
const validateStatusTransition = (currentStatus, newStatus) => {
  const validTransitions = {
    [ORDER_STATUS.PENDING]: [ORDER_STATUS.CONFIRMED, ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.CONFIRMED]: [ORDER_STATUS.PROCESSING, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.PROCESSING]: [ORDER_STATUS.SHIPPED, ORDER_STATUS.CANCELLED],
    [ORDER_STATUS.SHIPPED]: [ORDER_STATUS.DELIVERED],
    [ORDER_STATUS.DELIVERED]: [], // Final state
    [ORDER_STATUS.CANCELLED]: [], // Final state
  };

  const allowed = validTransitions[currentStatus] || [];

  if (!allowed.includes(newStatus)) {
    throw ApiError.badRequest(
      `Cannot transition from "${currentStatus}" to "${newStatus}"`
    );
  }
};

/**
 * Restore inventory when order is cancelled
 */
const restoreInventory = async (order) => {
  for (const item of order.items) {
    await SparePart.findByIdAndUpdate(item.product, {
      $inc: { stock: item.quantity, soldCount: -item.quantity },
    });
  }
};

module.exports = {
  createOrderFromCart,
  createOrder,
  updateOrderStatus,
  cancelOrder,
  getUserOrders,
  getOrderById,
  getOrderByNumber,
  getAllOrders,
  getOrderStats,
};
