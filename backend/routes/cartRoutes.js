const router = require("express").Router();
const cartController = require("../controllers/cartController");
const { auth, optionalAuth } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  addItemSchema,
  updateQuantitySchema,
  applyCouponSchema,
} = require("./cartValidation");

/**
 * Cart Routes
 *
 * All routes support both authenticated users and guest sessions.
 * Guest sessions use X-Session-ID header for cart identification.
 */

// Apply optional auth to all routes (attach user if logged in)
router.use(optionalAuth);

/**
 * @route   GET /api/v1/cart
 * @desc    Get cart contents
 * @access  Public (user or session)
 */
router.get("/", cartController.getCart);

/**
 * @route   POST /api/v1/cart/items
 * @desc    Add item to cart
 * @access  Public (user or session)
 */
router.post("/items", validate(addItemSchema), cartController.addItem);

/**
 * @route   PUT /api/v1/cart/items/:productId
 * @desc    Update item quantity
 * @access  Public (user or session)
 */
router.put(
  "/items/:productId",
  validate(updateQuantitySchema),
  cartController.updateQuantity
);

/**
 * @route   DELETE /api/v1/cart/items/:productId
 * @desc    Remove item from cart
 * @access  Public (user or session)
 */
router.delete("/items/:productId", cartController.removeItem);

/**
 * @route   DELETE /api/v1/cart
 * @desc    Clear entire cart
 * @access  Public (user or session)
 */
router.delete("/", cartController.clearCart);

/**
 * @route   POST /api/v1/cart/coupon
 * @desc    Apply coupon code
 * @access  Public (user or session)
 */
router.post("/coupon", validate(applyCouponSchema), cartController.applyCoupon);

/**
 * @route   DELETE /api/v1/cart/coupon
 * @desc    Remove coupon
 * @access  Public (user or session)
 */
router.delete("/coupon", cartController.removeCoupon);

/**
 * @route   POST /api/v1/cart/merge
 * @desc    Merge guest cart into user cart (on login)
 * @access  Private (authenticated users only)
 */
router.post("/merge", auth, cartController.mergeCart);

module.exports = router;
