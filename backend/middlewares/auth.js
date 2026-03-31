const jwt = require("jsonwebtoken");
const config = require("../config");
const ApiError = require("../utils/ApiError");
const User = require("../models/User");

/**
 * Auth Middleware - Production Ready
 *
 * Features:
 * - JWT verification
 * - Token expiry handling
 * - Password change detection
 * - Account status verification
 * - Role-based authorization
 */

/**
 * Protect routes - Verify JWT token
 */
const auth = async (req, res, next) => {
  try {
    // 1. Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw ApiError.unauthorized("Access denied. No token provided.");
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      throw ApiError.unauthorized("Access denied. Invalid token format.");
    }

    // 2. Verify token
    let decoded;
    try {
      decoded = jwt.verify(token, config.jwt.secret);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        throw ApiError.unauthorized("Token has expired. Please refresh your token.");
      }
      if (err.name === "JsonWebTokenError") {
        throw ApiError.unauthorized("Invalid token. Please log in again.");
      }
      throw ApiError.unauthorized("Token verification failed.");
    }

    // 3. Check if user still exists
    const user = await User.findById(decoded.id);

    if (!user) {
      throw ApiError.unauthorized("User no longer exists.");
    }

    // 4. Check if user is active
    if (!user.isActive) {
      throw ApiError.forbidden("Your account has been deactivated.");
    }

    // 5. Check if password was changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      throw ApiError.unauthorized("Password was recently changed. Please log in again.");
    }

    // 6. Attach user to request
    req.user = user;
    req.userId = user._id;

    next();
  } catch (error) {
    if (error instanceof ApiError) {
      return next(error);
    }
    next(ApiError.unauthorized("Authentication failed."));
  }
};

/**
 * Optional auth - Attach user if token exists, but don't require it
 */
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next();
    }

    const token = authHeader.split(" ")[1];

    if (!token) {
      return next();
    }

    try {
      const decoded = jwt.verify(token, config.jwt.secret);
      const user = await User.findById(decoded.id);

      if (user && user.isActive && !user.changedPasswordAfter(decoded.iat)) {
        req.user = user;
        req.userId = user._id;
      }
    } catch {
      // Token invalid, but that's okay for optional auth
    }

    next();
  } catch {
    next();
  }
};

/**
 * Authorize by role
 * @param  {...string} roles - Allowed roles
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized("You must be logged in to access this resource."));
    }

    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Role '${req.user.role}' is not authorized to access this resource.`
        )
      );
    }

    next();
  };
};

/**
 * Require email verification
 */
const requireVerifiedEmail = (req, res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized("You must be logged in."));
  }

  if (!req.user.isEmailVerified) {
    return next(
      ApiError.forbidden("Please verify your email address to access this resource.")
    );
  }

  next();
};

/**
 * Attach client info to request (IP, User-Agent)
 */
const attachClientInfo = (req, res, next) => {
  req.clientInfo = {
    ipAddress: req.ip || req.connection.remoteAddress || req.headers["x-forwarded-for"],
    userAgent: req.headers["user-agent"] || "Unknown",
  };
  next();
};

module.exports = {
  auth,
  optionalAuth,
  authorize,
  requireVerifiedEmail,
  attachClientInfo,
};
