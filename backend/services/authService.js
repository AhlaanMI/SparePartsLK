const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const config = require("../config");
const User = require("../models/User");
const RefreshToken = require("../models/RefreshToken");
const ApiError = require("../utils/ApiError");

/**
 * Auth Service - Production Ready
 *
 * Features:
 * - JWT access tokens (short-lived)
 * - Refresh tokens (long-lived, stored in DB)
 * - Account lockout protection
 * - Password reset flow
 * - Email verification
 */

// ==========================================
// TOKEN GENERATION
// ==========================================

/**
 * Generate JWT access token
 * Short-lived (15 minutes by default)
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      email: user.email,
      role: user.role,
    },
    config.jwt.secret,
    { expiresIn: config.jwt.expiresIn || "15m" }
  );
};

/**
 * Generate both access and refresh tokens
 */
const generateTokenPair = async (user, userAgent, ipAddress) => {
  const accessToken = generateAccessToken(user);
  const refreshToken = await RefreshToken.generateToken(user._id, userAgent, ipAddress);

  return {
    accessToken,
    refreshToken: refreshToken.token,
    expiresIn: config.jwt.expiresIn || "15m",
  };
};

// ==========================================
// AUTHENTICATION
// ==========================================

/**
 * Register new user
 */
const register = async (userData, { userAgent, ipAddress }) => {
  const { name, email, password, phone } = userData;

  // Check if email already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    throw ApiError.conflict("Email already registered");
  }

  // Create user
  const user = await User.create({
    name,
    email: email.toLowerCase(),
    password,
    phone,
  });

  // Generate email verification token
  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  // Generate tokens
  const tokens = await generateTokenPair(user, userAgent, ipAddress);

  return {
    user: user.toJSON(),
    tokens,
    verificationToken, // In production, send this via email
  };
};

/**
 * Login user
 */
const login = async ({ email, password }, { userAgent, ipAddress }) => {
  // Find user with password and security fields
  const user = await User.findByCredentials(email.toLowerCase());

  if (!user) {
    throw ApiError.unauthorized("Invalid email or password");
  }

  // Check if account is active
  if (!user.isActive) {
    throw ApiError.forbidden("Account has been deactivated. Please contact support.");
  }

  // Check if account is locked
  if (user.isLocked) {
    const lockTimeRemaining = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw ApiError.forbidden(
      `Account is locked due to too many failed attempts. Try again in ${lockTimeRemaining} minutes.`
    );
  }

  // Verify password
  const isPasswordValid = await user.comparePassword(password);

  if (!isPasswordValid) {
    // Increment failed login attempts
    await user.incLoginAttempts();
    throw ApiError.unauthorized("Invalid email or password");
  }

  // Reset login attempts on successful login
  await user.resetLoginAttempts();

  // Update last login info
  await User.findByIdAndUpdate(user._id, {
    lastLogin: new Date(),
    lastLoginIP: ipAddress,
  });

  // Generate tokens
  const tokens = await generateTokenPair(user, userAgent, ipAddress);

  return {
    user: user.toJSON(),
    tokens,
  };
};

/**
 * Refresh access token
 */
const refreshAccessToken = async (refreshToken, { userAgent, ipAddress }) => {
  // Find the refresh token
  const storedToken = await RefreshToken.findActiveToken(refreshToken);

  if (!storedToken) {
    throw ApiError.unauthorized("Invalid or expired refresh token");
  }

  // Get the user
  const user = await User.findById(storedToken.user);

  if (!user || !user.isActive) {
    await storedToken.revoke();
    throw ApiError.unauthorized("User not found or inactive");
  }

  // Revoke old token and create new one (token rotation)
  const newRefreshToken = await RefreshToken.generateToken(user._id, userAgent, ipAddress);
  await storedToken.revoke(newRefreshToken.token);

  // Generate new access token
  const accessToken = generateAccessToken(user);

  return {
    accessToken,
    refreshToken: newRefreshToken.token,
    expiresIn: config.jwt.expiresIn || "15m",
  };
};

/**
 * Logout user (revoke refresh token)
 */
const logout = async (refreshToken) => {
  const storedToken = await RefreshToken.findActiveToken(refreshToken);

  if (storedToken) {
    await storedToken.revoke();
  }

  return { message: "Logged out successfully" };
};

/**
 * Logout from all devices
 */
const logoutAll = async (userId) => {
  await RefreshToken.revokeAllForUser(userId);
  return { message: "Logged out from all devices" };
};

// ==========================================
// PASSWORD MANAGEMENT
// ==========================================

/**
 * Change password (when logged in)
 */
const changePassword = async (userId, { currentPassword, newPassword }) => {
  const user = await User.findById(userId).select("+password");

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  // Verify current password
  const isPasswordValid = await user.comparePassword(currentPassword);
  if (!isPasswordValid) {
    throw ApiError.unauthorized("Current password is incorrect");
  }

  // Update password
  user.password = newPassword;
  await user.save();

  // Revoke all refresh tokens (force re-login on all devices)
  await RefreshToken.revokeAllForUser(userId);

  return { message: "Password changed successfully. Please log in again." };
};

/**
 * Forgot password - generate reset token
 */
const forgotPassword = async (email) => {
  const user = await User.findOne({ email: email.toLowerCase() });

  if (!user) {
    // Don't reveal if email exists (security)
    return { message: "If the email exists, a reset link will be sent." };
  }

  // Generate reset token
  const resetToken = user.createPasswordResetToken();
  await user.save({ validateBeforeSave: false });

  // In production, send this via email
  return {
    message: "If the email exists, a reset link will be sent.",
    resetToken, // Remove in production - send via email instead
  };
};

/**
 * Reset password using token
 */
const resetPassword = async (token, newPassword) => {
  // Find user by reset token
  const user = await User.findByResetToken(token);

  if (!user) {
    throw ApiError.badRequest("Invalid or expired reset token");
  }

  // Update password and clear reset token
  user.password = newPassword;
  user.passwordResetToken = undefined;
  user.passwordResetExpires = undefined;
  await user.save();

  // Revoke all refresh tokens
  await RefreshToken.revokeAllForUser(user._id);

  return { message: "Password reset successfully. Please log in with your new password." };
};

// ==========================================
// EMAIL VERIFICATION
// ==========================================

/**
 * Verify email
 */
const verifyEmail = async (token) => {
  const user = await User.findByVerificationToken(token);

  if (!user) {
    throw ApiError.badRequest("Invalid or expired verification token");
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save({ validateBeforeSave: false });

  return { message: "Email verified successfully" };
};

/**
 * Resend verification email
 */
const resendVerificationEmail = async (userId) => {
  const user = await User.findById(userId);

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  if (user.isEmailVerified) {
    throw ApiError.badRequest("Email is already verified");
  }

  const verificationToken = user.createEmailVerificationToken();
  await user.save({ validateBeforeSave: false });

  // In production, send via email
  return {
    message: "Verification email sent",
    verificationToken, // Remove in production
  };
};

// ==========================================
// USER PROFILE
// ==========================================

/**
 * Get current user profile
 */
const getProfile = async (userId) => {
  const user = await User.findById(userId)
    .populate("defaultVehicle")
    .populate("savedVehicles")
    .populate("wishlist");

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  return user;
};

/**
 * Update user profile
 */
const updateProfile = async (userId, updateData) => {
  // Prevent updating sensitive fields
  const { password, role, isActive, email, ...safeUpdateData } = updateData;

  const user = await User.findByIdAndUpdate(userId, safeUpdateData, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    throw ApiError.notFound("User not found");
  }

  return user;
};

module.exports = {
  register,
  login,
  refreshAccessToken,
  logout,
  logoutAll,
  changePassword,
  forgotPassword,
  resetPassword,
  verifyEmail,
  resendVerificationEmail,
  getProfile,
  updateProfile,
};
