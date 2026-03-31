const multer = require("multer");
const path = require("path");
const fs = require("fs");
const sharp = require("sharp");
const logger = require("../utils/logger");

const ALLOWED_MIME_TYPES = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/gif",
];

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB per file
const MAX_TOTAL_SIZE = 20 * 1024 * 1024; // 20MB total

const storage = multer.memoryStorage();

const ensureDir = (dirPath) => {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
};

const localStorage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadDir = path.join(__dirname, "..", "uploads", "products");
    ensureDir(uploadDir);
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const baseName = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9-_]/g, "")
      .slice(0, 40);
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${baseName || "product"}-${unique}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    logger.warn(`Invalid file type attempted: ${file.mimetype}`);
    return cb(
      new Error(
        `Invalid file type. Allowed types: ${ALLOWED_MIME_TYPES.join(", ")}`,
      ),
      false,
    );
  }
  cb(null, true);
};

const uploadSingle = (fieldName) => {
  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: 1,
    },
  }).single(fieldName);
};

const uploadMultiple = (fieldName, maxCount = 10) => {
  return multer({
    storage,
    fileFilter,
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: maxCount,
    },
  }).array(fieldName, maxCount);
};

const uploadLocalMultiple = (fieldName, maxCount = 10) => {
  return multer({
    storage: localStorage,
    fileFilter,
    limits: {
      fileSize: MAX_FILE_SIZE,
      files: maxCount,
    },
  }).array(fieldName, maxCount);
};

const validateFileContent = async (req, res, next) => {
  let sharpInstances = [];
  try {
    const files = req.files || (req.file ? [req.file] : []);

    if (files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No files uploaded",
      });
    }

    // Check total size
    const totalSize = files.reduce((sum, file) => sum + file.size, 0);
    if (totalSize > MAX_TOTAL_SIZE) {
      return res.status(400).json({
        success: false,
        message: `Total file size exceeds limit. Maximum: ${MAX_TOTAL_SIZE / 1024 / 1024}MB`,
      });
    }

    for (const file of files) {
      let sharpInstance = null;
      try {
        sharpInstance = sharp(file.buffer);
        sharpInstances.push(sharpInstance);

        const metadata = await sharpInstance.metadata();

        if (!metadata.format) {
          throw new Error("Invalid image format");
        }

        if (metadata.width < 200 || metadata.height < 200) {
          return res.status(400).json({
            success: false,
            message: `Image ${file.originalname} is too small. Minimum dimensions: 200x200px`,
          });
        }

        if (metadata.width > 5000 || metadata.height > 5000) {
          return res.status(400).json({
            success: false,
            message: `Image ${file.originalname} is too large. Maximum dimensions: 5000x5000px`,
          });
        }
      } catch (error) {
        logger.error(`File validation error: ${error.message}`);
        return res.status(400).json({
          success: false,
          message: `Invalid image file: ${file.originalname}`,
        });
      }
    }

    next();
  } catch (error) {
    logger.error(`File content validation error: ${error.message}`);
    res.status(400).json({
      success: false,
      message: "File validation failed",
    });
  } finally {
    // Clean up Sharp instances
    for (const instance of sharpInstances) {
      try {
        instance.destroy();
      } catch (err) {
        logger.error(`Sharp cleanup error: ${err.message}`);
      }
    }
  }
};

module.exports = {
  uploadSingle,
  uploadMultiple,
  uploadLocalMultiple,
  validateFileContent,
  ALLOWED_MIME_TYPES,
  MAX_FILE_SIZE,
  MAX_TOTAL_SIZE,
};
