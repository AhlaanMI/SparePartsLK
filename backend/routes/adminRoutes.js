const router = require("express").Router();
const adminController = require("../controllers/adminController");
const { auth, authorize } = require("../middlewares/auth");
const { ROLES } = require("../utils/constants");

/**
 * Admin Dashboard Routes
 *
 * All routes require admin authentication and authorization.
 * Provides comprehensive management and analytics capabilities.
 */

// Apply admin authorization to all routes
router.use(auth, authorize(ROLES.ADMIN));

// ============================================================================
// DASHBOARD ANALYTICS
// ============================================================================

/**
 * @route   GET /api/v1/admin/dashboard/overview
 * @desc    Get dashboard overview with key metrics
 * @access  Private/Admin
 */
router.get("/dashboard/overview", adminController.getDashboardOverview);

/**
 * @route   GET /api/v1/admin/dashboard/sales
 * @desc    Get sales analytics and performance
 * @access  Private/Admin
 */
router.get("/dashboard/sales", adminController.getSalesAnalytics);

/**
 * @route   GET /api/v1/admin/dashboard/users
 * @desc    Get user analytics and growth metrics
 * @access  Private/Admin
 */
router.get("/dashboard/users", adminController.getUserAnalytics);

/**
 * @route   GET /api/v1/admin/dashboard/inventory
 * @desc    Get inventory analytics and stock levels
 * @access  Private/Admin
 */
router.get("/dashboard/inventory", adminController.getInventoryAnalytics);

// ============================================================================
// PRODUCT MANAGEMENT
// ============================================================================

/**
 * @route   GET /api/v1/admin/products
 * @desc    Get all products with advanced filtering
 * @access  Private/Admin
 */
router.get("/products", adminController.getAllProducts);

/**
 * @route   PUT /api/v1/admin/products/bulk
 * @desc    Bulk update products
 * @access  Private/Admin
 */
router.put("/products/bulk", adminController.bulkUpdateProducts);

/**
 * @route   DELETE /api/v1/admin/products/bulk
 * @desc    Bulk delete products
 * @access  Private/Admin
 */
router.delete("/products/bulk", adminController.bulkDeleteProducts);

// ============================================================================
// ORDER MANAGEMENT
// ============================================================================

/**
 * @route   GET /api/v1/admin/orders/:id
 * @desc    Get detailed order information
 * @access  Private/Admin
 */
router.get("/orders/:id", adminController.getOrderDetails);

/**
 * @route   PUT /api/v1/admin/orders/bulk-status
 * @desc    Bulk update order status
 * @access  Private/Admin
 */
router.put("/orders/bulk-status", adminController.bulkUpdateOrderStatus);

// ============================================================================
// CATEGORY MANAGEMENT
// ============================================================================

/**
 * @route   GET /api/v1/admin/categories/detailed
 * @desc    Get categories with product counts
 * @access  Private/Admin
 */
router.get("/categories/detailed", adminController.getCategoriesDetailed);

/**
 * @route   PUT /api/v1/admin/categories/reorder
 * @desc    Reorder categories
 * @access  Private/Admin
 */
router.put("/categories/reorder", adminController.reorderCategories);

// ============================================================================
// USER MANAGEMENT
// ============================================================================

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users with filtering and pagination
 * @access  Private/Admin
 */
router.get("/users", adminController.getAllUsers);

/**
 * @route   PUT /api/v1/admin/users/:id/status
 * @desc    Activate or deactivate user
 * @access  Private/Admin
 */
router.put("/users/:id/status", adminController.updateUserStatus);

/**
 * @route   PUT /api/v1/admin/users/:id/role
 * @desc    Update user role
 * @access  Private/Admin
 */
router.put("/users/:id/role", adminController.updateUserRole);

module.exports = router;
