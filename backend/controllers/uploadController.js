const {
  uploadToCloudinary,
  deleteFromCloudinary,
  deleteMultipleFromCloudinary,
  getOptimizedUrl,
} = require("../config/cloudinary");
const logger = require("../utils/logger");

// Helper function to sanitize folder name
const sanitizeFolderPath = (folder) => {
  if (!folder || typeof folder !== "string") return "products";

  // Remove any path traversal attempts
  let sanitized = folder.replace(/\.\./g, "").replace(/[\/\\]/g, "-");

  // Allow only alphanumeric, hyphens, and underscores
  sanitized = sanitized.replace(/[^a-zA-Z0-9-_]/g, "");

  // Limit length
  if (sanitized.length > 50) sanitized = sanitized.substring(0, 50);

  return sanitized || "products";
};

/**
 * Upload single image
 * @route POST /api/v1/uploads/image
 * @access Private/Admin
 */
exports.uploadSingleImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: "No file uploaded",
      });
    }

    const folder = sanitizeFolderPath(req.body.folder);

    const result = await uploadToCloudinary(req.file.buffer, {
      folder,
    });

    logger.info(`Image uploaded successfully: ${result.public_id}`);

    res.status(201).json({
      success: true,
      data: {
        url: result.secure_url,
        publicId: result.public_id,
        width: result.width,
        height: result.height,
        format: result.format,
        size: result.bytes,
      },
    });
  } catch (error) {
    logger.error(`Upload error: ${error.message}`);
    next(error);
  }
};

/**
 * Upload multiple images
 * @route POST /api/v1/uploads/images
 * @access Private/Admin
 */
exports.uploadMultipleImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
      });
    }

    const folder = sanitizeFolderPath(req.body.folder);

    const uploadPromises = req.files.map((file) =>
      uploadToCloudinary(file.buffer, {
        folder,
      })
        .then((result) => ({ status: "fulfilled", value: result }))
        .catch((error) => ({ status: "rejected", reason: error })),
    );

    const results = await Promise.all(uploadPromises);

    // Separate successful and failed uploads
    const successful = results
      .filter((r) => r.status === "fulfilled")
      .map((r) => r.value);
    const failed = results.filter((r) => r.status === "rejected");

    const images = successful.map((result) => ({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      size: result.bytes,
    }));

    logger.info(
      `${images.length} images uploaded successfully, ${failed.length} failed`,
    );

    const response = {
      success: true,
      count: images.length,
      data: images,
    };

    if (failed.length > 0) {
      response.warning = `${failed.length} file(s) failed to upload`;
      response.failed = failed.length;
    }

    res.status(201).json(response);
  } catch (error) {
    logger.error(`Multiple upload error: ${error.message}`);
    next(error);
  }
};

/**
 * Upload product images with specific configuration
 * @route POST /api/v1/uploads/products
 * @access Private/Admin
 */
exports.uploadProductImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
      });
    }

    const uploadPromises = req.files.map((file, index) =>
      uploadToCloudinary(file.buffer, {
        folder: "products",
        transformation: [
          {
            width: 1200,
            height: 1200,
            crop: "limit",
            quality: "auto:good",
          },
        ],
      })
        .then((result) => ({ status: "fulfilled", value: result, index }))
        .catch((error) => ({ status: "rejected", reason: error, index })),
    );

    const results = await Promise.all(uploadPromises);

    // Separate successful and failed uploads
    const successful = results.filter((r) => r.status === "fulfilled");
    const failed = results.filter((r) => r.status === "rejected");

    const images = successful.map((result) => ({
      url: result.value.secure_url,
      publicId: result.value.public_id,
      width: result.value.width,
      height: result.value.height,
      format: result.value.format,
      size: result.value.bytes,
      isPrimary: result.index === 0,
    }));

    logger.info(
      `${images.length} product images uploaded successfully, ${failed.length} failed`,
    );

    const response = {
      success: true,
      message: "Product images uploaded successfully",
      count: images.length,
      data: images,
    };

    if (failed.length > 0) {
      response.warning = `${failed.length} file(s) failed to upload`;
      response.failed = failed.length;
    }

    res.status(201).json(response);
  } catch (error) {
    logger.error(`Product upload error: ${error.message}`);
    next(error);
  }
};

/**
 * Upload product images to local storage
 * @route POST /api/v1/uploads/local-products
 * @access Private/Admin
 */
exports.uploadLocalProductImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
      });
    }

    const baseUrl = `${req.protocol}://${req.get("host")}`;

    const images = req.files.map((file, index) => ({
      url: `${baseUrl}/uploads/products/${file.filename}`,
      filename: file.filename,
      size: file.size,
      mimeType: file.mimetype,
      isPrimary: index === 0,
    }));

    res.status(201).json({
      success: true,
      message: "Product images uploaded successfully",
      count: images.length,
      data: images,
    });
  } catch (error) {
    logger.error(`Local product upload error: ${error.message}`);
    next(error);
  }
};

/**
 * Delete single image
 * @route DELETE /api/v1/uploads/image/:publicId
 * @access Private/Admin
 */
exports.deleteSingleImage = async (req, res, next) => {
  try {
    const { publicId } = req.params;

    if (!publicId) {
      return res.status(400).json({
        success: false,
        message: "Public ID is required",
      });
    }

    const result = await deleteFromCloudinary(publicId);

    if (result.result !== "ok") {
      return res.status(404).json({
        success: false,
        message: "Image not found",
      });
    }

    res.json({
      success: true,
      message: "Image deleted successfully",
    });
  } catch (error) {
    logger.error(`Delete error: ${error.message}`);
    next(error);
  }
};

/**
 * Delete multiple images
 * @route POST /api/v1/uploads/delete-many
 * @access Private/Admin
 */
exports.deleteMultipleImages = async (req, res, next) => {
  try {
    const { publicIds } = req.body;

    if (!publicIds || !Array.isArray(publicIds) || publicIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Public IDs array is required",
      });
    }

    const result = await deleteMultipleFromCloudinary(publicIds);

    res.json({
      success: true,
      message: "Images deleted successfully",
      deleted: Object.keys(result.deleted).length,
    });
  } catch (error) {
    logger.error(`Bulk delete error: ${error.message}`);
    next(error);
  }
};

/**
 * Get optimized image URL
 * @route GET /api/v1/uploads/optimize
 * @access Public
 */
exports.getOptimizedUrl = async (req, res, next) => {
  try {
    const { publicId, width, height, quality } = req.query;

    if (!publicId) {
      return res.status(400).json({
        success: false,
        message: "Public ID is required",
      });
    }

    const transformation = [];
    if (width || height) {
      const parsedWidth = width ? parseInt(width, 10) : undefined;
      const parsedHeight = height ? parseInt(height, 10) : undefined;

      // Validate parsed values
      if (
        width &&
        (isNaN(parsedWidth) || parsedWidth < 1 || parsedWidth > 5000)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid width (must be 1-5000)",
        });
      }

      if (
        height &&
        (isNaN(parsedHeight) || parsedHeight < 1 || parsedHeight > 5000)
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid height (must be 1-5000)",
        });
      }

      transformation.push({
        width: parsedWidth,
        height: parsedHeight,
        crop: "limit",
        quality: quality || "auto:eco",
      });
    }

    const url = getOptimizedUrl(publicId, {
      transformation: transformation.length > 0 ? transformation : undefined,
    });

    res.json({
      success: true,
      data: {
        url,
        publicId,
      },
    });
  } catch (error) {
    logger.error(`Optimize URL error: ${error.message}`);
    next(error);
  }
};
