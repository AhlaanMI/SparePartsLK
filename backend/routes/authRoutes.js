const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const authController = require("../controllers/authController");
const { auth, attachClientInfo } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  registerSchema,
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  updateProfileSchema,
} = require("./authValidation");

/**
 * Auth Routes - Production Ready
 *
 * Rate limiting applied to sensitive endpoints
 * Client info attached for security tracking
 */

// Rate limiters
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // 5 attempts per window
  message: {
    success: false,
    message: "Too many attempts. Please try again in 15 minutes.",
  },
  standardHeaders: true,
  legacyHeaders: false,
});

const passwordResetLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 3, // 3 attempts per hour
  message: {
    success: false,
    message: "Too many password reset attempts. Please try again in an hour.",
  },
});

// Apply client info middleware to all routes
router.use(attachClientInfo);

// ==========================================
// PUBLIC ROUTES
// ==========================================

// Registration
router.post("/register", authLimiter, validate(registerSchema), authController.register);

// Login
router.post("/login", authLimiter, validate(loginSchema), authController.login);

// Refresh token
router.post("/refresh", authController.refreshToken);

// Logout
router.post("/logout", authController.logout);

// Forgot password
router.post(
  "/forgot-password",
  passwordResetLimiter,
  validate(forgotPasswordSchema),
  authController.forgotPassword
);

// Reset password
router.post(
  "/reset-password/:token",
  passwordResetLimiter,
  validate(resetPasswordSchema),
  authController.resetPassword
);

// Verify email
router.post("/verify-email/:token", authController.verifyEmail);

// ==========================================
// PROTECTED ROUTES (require authentication)
// ==========================================

// Get current user
router.get("/me", auth, authController.getMe);

// Update profile
router.put("/me", auth, validate(updateProfileSchema), authController.updateMe);

// Change password
router.post(
  "/change-password",
  auth,
  validate(changePasswordSchema),
  authController.changePassword
);

// Logout from all devices
router.post("/logout-all", auth, authController.logoutAll);

// Resend verification email
router.post("/resend-verification", auth, authController.resendVerification);

module.exports = router;
