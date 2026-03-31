const router = require("express").Router();
const rateLimit = require("express-rate-limit");
const uploadController = require("../controllers/uploadController");
const { auth, authorize } = require("../middlewares/auth");
const {
  uploadSingle,
  uploadMultiple,
  uploadLocalMultiple,
  validateFileContent,
} = require("../config/multer");

/**
 * Upload Routes
 *
 * Rate limited to prevent abuse.
 * Admin only for upload/delete operations.
 */

// Rate limiter for uploads
const uploadLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 50,
  message: {
    success: false,
    message: "Too many uploads. Please try again later.",
  },
});

// Public route
router.get("/optimize", uploadController.getOptimizedUrl);

// Admin routes
router.post(
  "/image",
  auth,
  authorize("admin"),
  uploadLimiter,
  uploadSingle("image"),
  validateFileContent,
  uploadController.uploadSingleImage,
);

router.post(
  "/images",
  auth,
  authorize("admin"),
  uploadLimiter,
  uploadMultiple("images", 10),
  validateFileContent,
  uploadController.uploadMultipleImages,
);

router.post(
  "/products",
  auth,
  authorize("admin"),
  uploadLimiter,
  uploadMultiple("images", 10),
  validateFileContent,
  uploadController.uploadProductImages,
);

router.post(
  "/local-products",
  auth,
  authorize("admin"),
  uploadLimiter,
  uploadLocalMultiple("images", 10),
  uploadController.uploadLocalProductImages,
);

router.delete(
  "/image/:publicId",
  auth,
  authorize("admin"),
  uploadController.deleteSingleImage,
);

router.post(
  "/delete-many",
  auth,
  authorize("admin"),
  uploadController.deleteMultipleImages,
);

module.exports = router;
