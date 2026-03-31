const router = require("express").Router();
const orderController = require("../controllers/orderController");
const { auth, authorize } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  createOrderSchema,
  createDirectOrderSchema,
  updateStatusSchema,
  cancelOrderSchema,
  orderQuerySchema,
  adminOrderQuerySchema,
} = require("./orderValidation");

/**
 * Order Routes
 *
 * Customer routes: Create, view, cancel own orders
 * Admin routes: View all orders, update status, statistics
 */

// All routes require authentication
router.use(auth);

// ==========================================
// CUSTOMER ROUTES
// ==========================================

/**
 * @route   POST /api/v1/orders
 * @desc    Create order from cart
 * @access  Private
 */
router.post("/", validate(createOrderSchema), orderController.createOrder);

/**
 * @route   POST /api/v1/orders/direct
 * @desc    Create order directly (without cart)
 * @access  Private
 */
router.post(
  "/direct",
  validate(createDirectOrderSchema),
  orderController.createDirectOrder
);

/**
 * @route   GET /api/v1/orders
 * @desc    Get user's order history
 * @access  Private
 */
router.get("/", validate(orderQuerySchema, "query"), orderController.getMyOrders);

/**
 * @route   GET /api/v1/orders/number/:orderNumber
 * @desc    Get order by order number
 * @access  Private
 */
router.get("/number/:orderNumber", orderController.getOrderByNumber);

/**
 * @route   GET /api/v1/orders/:id
 * @desc    Get order by ID
 * @access  Private
 */
router.get("/:id", orderController.getOrder);

/**
 * @route   POST /api/v1/orders/:id/cancel
 * @desc    Cancel order (customer)
 * @access  Private
 */
router.post(
  "/:id/cancel",
  validate(cancelOrderSchema),
  orderController.cancelOrder
);

// ==========================================
// ADMIN ROUTES
// ==========================================

/**
 * @route   GET /api/v1/orders/admin/all
 * @desc    Get all orders
 * @access  Private (Admin)
 */
router.get(
  "/admin/all",
  authorize("admin"),
  validate(adminOrderQuerySchema, "query"),
  orderController.getAllOrders
);

/**
 * @route   GET /api/v1/orders/admin/stats
 * @desc    Get order statistics
 * @access  Private (Admin)
 */
router.get("/admin/stats", authorize("admin"), orderController.getOrderStats);

/**
 * @route   PUT /api/v1/orders/:id/status
 * @desc    Update order status
 * @access  Private (Admin)
 */
router.put(
  "/:id/status",
  authorize("admin"),
  validate(updateStatusSchema),
  orderController.updateOrderStatus
);

module.exports = router;
