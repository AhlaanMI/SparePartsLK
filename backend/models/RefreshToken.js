const mongoose = require("mongoose");
const crypto = require("crypto");

/**
 * Refresh Token Schema
 *
 * Design Decisions:
 * - Stored in database for revocation capability
 * - TTL index for automatic cleanup of expired tokens
 * - Device/browser tracking for security
 * - One user can have multiple refresh tokens (multiple devices)
 */
const refreshTokenSchema = new mongoose.Schema(
  {
    token: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    // Device information
    userAgent: String,
    ipAddress: String,
    // Revocation
    isRevoked: {
      type: Boolean,
      default: false,
    },
    revokedAt: Date,
    replacedByToken: String,
  },
  { timestamps: true }
);

// TTL index - automatically delete expired tokens
refreshTokenSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

// Index for finding user's tokens
refreshTokenSchema.index({ user: 1, isRevoked: 1 });

// Check if token is expired
refreshTokenSchema.virtual("isExpired").get(function () {
  return Date.now() >= this.expiresAt;
});

// Check if token is active (not expired and not revoked)
refreshTokenSchema.virtual("isActive").get(function () {
  return !this.isRevoked && !this.isExpired;
});

/**
 * Generate a new refresh token
 */
refreshTokenSchema.statics.generateToken = async function (userId, userAgent, ipAddress) {
  const token = crypto.randomBytes(64).toString("hex");
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 days

  const refreshToken = await this.create({
    token,
    user: userId,
    expiresAt,
    userAgent,
    ipAddress,
  });

  return refreshToken;
};

/**
 * Find active token
 */
refreshTokenSchema.statics.findActiveToken = async function (token) {
  return this.findOne({
    token,
    isRevoked: false,
    expiresAt: { $gt: new Date() },
  });
};

/**
 * Revoke token
 */
refreshTokenSchema.methods.revoke = async function (replacedByToken = null) {
  this.isRevoked = true;
  this.revokedAt = new Date();
  if (replacedByToken) {
    this.replacedByToken = replacedByToken;
  }
  return this.save();
};

/**
 * Revoke all tokens for a user
 */
refreshTokenSchema.statics.revokeAllForUser = async function (userId) {
  return this.updateMany(
    { user: userId, isRevoked: false },
    { isRevoked: true, revokedAt: new Date() }
  );
};

/**
 * Clean up old revoked tokens (run periodically)
 */
refreshTokenSchema.statics.cleanupOldTokens = async function () {
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  return this.deleteMany({
    $or: [{ isRevoked: true, revokedAt: { $lt: thirtyDaysAgo } }, { expiresAt: { $lt: new Date() } }],
  });
};

module.exports = mongoose.model("RefreshToken", refreshTokenSchema);
