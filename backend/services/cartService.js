const Cart = require("../models/Cart");
const SparePart = require("../models/SparePart");
const ApiError = require("../utils/ApiError");

/**
 * Cart Service
 *
 * Business logic for shopping cart operations.
 * Supports both authenticated users and guest sessions.
 */

/**
 * Get cart for user or session
 */
const getCart = async (userId, sessionId) => {
  let cart;

  if (userId) {
    cart = await Cart.getOrCreateForUser(userId);
  } else if (sessionId) {
    cart = await Cart.findOne({ sessionId });
    if (!cart) {
      cart = new Cart({ sessionId });
      await cart.save();
    }
  } else {
    throw ApiError.badRequest("User ID or Session ID required");
  }

  // Populate product details and calculate current prices
  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  // Build response with price comparison
  const cartData = buildCartResponse(cart);

  return cartData;
};

/**
 * Add item to cart
 */
const addItem = async (userId, sessionId, { productId, quantity = 1, vehicleId }) => {
  // Validate product exists and is in stock
  const product = await SparePart.findById(productId);

  if (!product) {
    throw ApiError.notFound("Product not found");
  }

  if (product.stock < quantity) {
    throw ApiError.badRequest(
      `Insufficient stock. Only ${product.stock} available.`
    );
  }

  // Get or create cart
  let cart;
  if (userId) {
    cart = await Cart.getOrCreateForUser(userId);
  } else if (sessionId) {
    cart = await Cart.findOne({ sessionId });
    if (!cart) {
      cart = new Cart({ sessionId });
    }
  } else {
    throw ApiError.badRequest("User ID or Session ID required");
  }

  // Check if item already in cart
  const existingItem = cart.items.find(
    (item) => item.product.toString() === productId
  );

  if (existingItem) {
    const newQuantity = existingItem.quantity + quantity;
    if (newQuantity > product.stock) {
      throw ApiError.badRequest(
        `Cannot add ${quantity} more. Only ${product.stock - existingItem.quantity} additional available.`
      );
    }
    existingItem.quantity = newQuantity;
  } else {
    cart.items.push({
      product: productId,
      quantity,
      priceAtAdd: product.price,
      selectedVehicle: vehicleId,
    });
  }

  await cart.save();

  // Populate and return
  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  return buildCartResponse(cart);
};

/**
 * Update item quantity
 */
const updateQuantity = async (userId, sessionId, { productId, quantity }) => {
  const cart = await findCart(userId, sessionId);

  if (!cart) {
    throw ApiError.notFound("Cart not found");
  }

  // Find the item
  const item = cart.items.find(
    (item) => item.product.toString() === productId
  );

  if (!item) {
    throw ApiError.notFound("Item not found in cart");
  }

  if (quantity <= 0) {
    // Remove item if quantity is 0 or less
    cart.items = cart.items.filter(
      (item) => item.product.toString() !== productId
    );
  } else {
    // Check stock
    const product = await SparePart.findById(productId);
    if (!product) {
      throw ApiError.notFound("Product no longer exists");
    }

    if (quantity > product.stock) {
      throw ApiError.badRequest(
        `Insufficient stock. Only ${product.stock} available.`
      );
    }

    item.quantity = quantity;
  }

  await cart.save();

  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  return buildCartResponse(cart);
};

/**
 * Remove item from cart
 */
const removeItem = async (userId, sessionId, productId) => {
  const cart = await findCart(userId, sessionId);

  if (!cart) {
    throw ApiError.notFound("Cart not found");
  }

  const itemIndex = cart.items.findIndex(
    (item) => item.product.toString() === productId
  );

  if (itemIndex === -1) {
    throw ApiError.notFound("Item not found in cart");
  }

  cart.items.splice(itemIndex, 1);
  await cart.save();

  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  return buildCartResponse(cart);
};

/**
 * Clear entire cart
 */
const clearCart = async (userId, sessionId) => {
  const cart = await findCart(userId, sessionId);

  if (!cart) {
    throw ApiError.notFound("Cart not found");
  }

  cart.clearCart();
  await cart.save();

  return buildCartResponse(cart);
};

/**
 * Apply coupon code
 */
const applyCoupon = async (userId, sessionId, couponCode) => {
  const cart = await findCart(userId, sessionId);

  if (!cart) {
    throw ApiError.notFound("Cart not found");
  }

  // TODO: Implement coupon validation logic
  // For now, simple percentage discount simulation
  const validCoupons = {
    SAVE10: { type: "percentage", value: 10 },
    SAVE20: { type: "percentage", value: 20 },
    FLAT500: { type: "fixed", value: 500 },
  };

  const coupon = validCoupons[couponCode.toUpperCase()];

  if (!coupon) {
    throw ApiError.badRequest("Invalid coupon code");
  }

  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  const subtotal = cart.items.reduce(
    (sum, item) => sum + item.priceAtAdd * item.quantity,
    0
  );

  let discountAmount;
  if (coupon.type === "percentage") {
    discountAmount = Math.round((subtotal * coupon.value) / 100);
  } else {
    discountAmount = coupon.value;
  }

  cart.couponCode = couponCode.toUpperCase();
  cart.discountAmount = discountAmount;
  await cart.save();

  return buildCartResponse(cart);
};

/**
 * Remove coupon
 */
const removeCoupon = async (userId, sessionId) => {
  const cart = await findCart(userId, sessionId);

  if (!cart) {
    throw ApiError.notFound("Cart not found");
  }

  cart.couponCode = undefined;
  cart.discountAmount = 0;
  await cart.save();

  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  return buildCartResponse(cart);
};

/**
 * Merge guest cart into user cart on login
 */
const mergeGuestCart = async (userId, sessionId) => {
  const cart = await Cart.mergeGuestCart(userId, sessionId);

  await cart.populate({
    path: "items.product",
    select: "name sku price stock images brand",
  });

  return buildCartResponse(cart);
};

// ==========================================
// HELPER FUNCTIONS
// ==========================================

/**
 * Find cart by user or session
 */
const findCart = async (userId, sessionId) => {
  if (userId) {
    return Cart.findOne({ user: userId });
  } else if (sessionId) {
    return Cart.findOne({ sessionId });
  }
  return null;
};

/**
 * Build cart response with calculations
 */
const buildCartResponse = (cart) => {
  const items = cart.items.map((item) => {
    const product = item.product;
    const currentPrice = product?.price || item.priceAtAdd;
    const priceChanged = currentPrice !== item.priceAtAdd;
    const itemSubtotal = item.priceAtAdd * item.quantity;

    return {
      _id: item._id,
      product: product
        ? {
            _id: product._id,
            name: product.name,
            sku: product.sku,
            brand: product.brand,
            image: product.images?.[0] || null,
            currentPrice: currentPrice,
            stock: product.stock,
          }
        : null,
      quantity: item.quantity,
      priceAtAdd: item.priceAtAdd,
      currentPrice: currentPrice,
      priceChanged: priceChanged,
      priceDifference: priceChanged ? currentPrice - item.priceAtAdd : 0,
      itemSubtotal: itemSubtotal,
      selectedVehicle: item.selectedVehicle,
      addedAt: item.addedAt,
    };
  });

  // Calculate totals
  const subtotal = items.reduce((sum, item) => sum + item.itemSubtotal, 0);
  const discount = cart.discountAmount || 0;
  const total = Math.max(0, subtotal - discount);
  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0);

  // Check for out-of-stock items
  const hasOutOfStock = items.some(
    (item) => item.product && item.quantity > item.product.stock
  );

  // Check for price changes
  const hasPriceChanges = items.some((item) => item.priceChanged);

  return {
    _id: cart._id,
    items,
    itemCount: items.length,
    totalItems,
    summary: {
      subtotal,
      discount,
      total,
      couponCode: cart.couponCode || null,
    },
    warnings: {
      hasOutOfStock,
      hasPriceChanges,
      outOfStockItems: items
        .filter((item) => item.product && item.quantity > item.product.stock)
        .map((item) => item.product.name),
      priceChangedItems: items
        .filter((item) => item.priceChanged)
        .map((item) => ({
          name: item.product?.name,
          oldPrice: item.priceAtAdd,
          newPrice: item.currentPrice,
        })),
    },
    notes: cart.notes,
    updatedAt: cart.updatedAt,
  };
};

module.exports = {
  getCart,
  addItem,
  updateQuantity,
  removeItem,
  clearCart,
  applyCoupon,
  removeCoupon,
  mergeGuestCart,
};
