const cartService = require("../services/cartService");
const { successResponse } = require("../utils/response");

/**
 * Cart Controller
 *
 * Handles HTTP requests for shopping cart operations.
 * Supports both authenticated users and guest sessions.
 */

/**
 * Get user/session identification from request
 */
const getCartIdentifier = (req) => {
  const userId = req.user?._id || null;
  const sessionId = req.headers["x-session-id"] || req.cookies?.sessionId || null;
  return { userId, sessionId };
};

/**
 * @desc    Get cart contents
 * @route   GET /api/v1/cart
 * @access  Public (user or session)
 */
const getCart = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);
    const cart = await cartService.getCart(userId, sessionId);

    return successResponse(res, 200, "Cart retrieved successfully", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Add item to cart
 * @route   POST /api/v1/cart/items
 * @access  Public (user or session)
 */
const addItem = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);
    const { productId, quantity, vehicleId } = req.body;

    const cart = await cartService.addItem(userId, sessionId, {
      productId,
      quantity,
      vehicleId,
    });

    return successResponse(res, 200, "Item added to cart", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Update item quantity
 * @route   PUT /api/v1/cart/items/:productId
 * @access  Public (user or session)
 */
const updateQuantity = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);
    const { productId } = req.params;
    const { quantity } = req.body;

    const cart = await cartService.updateQuantity(userId, sessionId, {
      productId,
      quantity,
    });

    return successResponse(res, 200, "Cart updated successfully", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove item from cart
 * @route   DELETE /api/v1/cart/items/:productId
 * @access  Public (user or session)
 */
const removeItem = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);
    const { productId } = req.params;

    const cart = await cartService.removeItem(userId, sessionId, productId);

    return successResponse(res, 200, "Item removed from cart", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Clear entire cart
 * @route   DELETE /api/v1/cart
 * @access  Public (user or session)
 */
const clearCart = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);

    const cart = await cartService.clearCart(userId, sessionId);

    return successResponse(res, 200, "Cart cleared successfully", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Apply coupon code
 * @route   POST /api/v1/cart/coupon
 * @access  Public (user or session)
 */
const applyCoupon = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);
    const { couponCode } = req.body;

    const cart = await cartService.applyCoupon(userId, sessionId, couponCode);

    return successResponse(res, 200, "Coupon applied successfully", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Remove coupon
 * @route   DELETE /api/v1/cart/coupon
 * @access  Public (user or session)
 */
const removeCoupon = async (req, res, next) => {
  try {
    const { userId, sessionId } = getCartIdentifier(req);

    const cart = await cartService.removeCoupon(userId, sessionId);

    return successResponse(res, 200, "Coupon removed", cart);
  } catch (error) {
    next(error);
  }
};

/**
 * @desc    Merge guest cart into user cart
 * @route   POST /api/v1/cart/merge
 * @access  Private (authenticated users only)
 */
const mergeCart = async (req, res, next) => {
  try {
    const userId = req.user._id;
    const sessionId = req.headers["x-session-id"] || req.body.sessionId;

    if (!sessionId) {
      return successResponse(res, 200, "No guest cart to merge", null);
    }

    const cart = await cartService.mergeGuestCart(userId, sessionId);

    return successResponse(res, 200, "Carts merged successfully", cart);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addItem,
  updateQuantity,
  removeItem,
  clearCart,
  applyCoupon,
  removeCoupon,
  mergeCart,
};
