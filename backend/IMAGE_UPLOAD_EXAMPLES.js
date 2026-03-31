/**
 * Example: Integrating Image Upload with Product/Spare Part Creation
 *
 * This file demonstrates how to use the image upload system
 * in your product and spare part workflows.
 */

// ============================================================================
// Example 1: Creating a Product with Images
// ============================================================================

/**
 * Controller method to create a product with images
 * Route: POST /api/v1/products/with-images
 */
const createProductWithImages = async (req, res, next) => {
  try {
    // Step 1: Upload images first (handled by multer middleware)
    // Assuming images are already uploaded by uploadController.uploadProductImages
    // and their data is in req.uploadedImages

    const { name, description, price, category, stock } = req.body;

    // Step 2: Get uploaded image data from previous middleware
    const images = req.uploadedImages; // Set by custom middleware after upload

    // Step 3: Create product with image URLs
    const product = await Product.create({
      name,
      description,
      price,
      category,
      stock,
      images: images.map((img) => ({
        url: img.url,
        publicId: img.publicId,
        isPrimary: img.isPrimary,
      })),
    });

    res.status(201).json({
      success: true,
      data: product,
    });
  } catch (error) {
    // If product creation fails, delete uploaded images
    if (req.uploadedImages) {
      const publicIds = req.uploadedImages.map((img) => img.publicId);
      await deleteMultipleFromCloudinary(publicIds);
    }
    next(error);
  }
};

// ============================================================================
// Example 2: Custom Middleware to Chain Upload with Creation
// ============================================================================

/**
 * Middleware to store uploaded image data for next handler
 */
const storeUploadedImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: "No images uploaded",
      });
    }

    const { uploadToCloudinary } = require("./config/cloudinary");

    // Upload all images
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
      }),
    );

    const results = await Promise.all(uploadPromises);

    // Store in request object for next middleware
    req.uploadedImages = results.map((result, index) => ({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      size: result.bytes,
      isPrimary: index === 0,
    }));

    next();
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// Example 3: Route Configuration
// ============================================================================

/**
 * In routes/productRoutes.js
 */
const router = require("express").Router();
const { auth, authorize } = require("./middlewares/auth");
const { uploadMultiple, validateFileContent } = require("./config/multer");
const { storeUploadedImages } = require("./middlewares/uploadMiddleware");
const productController = require("./controllers/productController");

// Create product with images in one request
router.post(
  "/with-images",
  auth,
  authorize("admin"),
  uploadMultiple("images", 10),
  validateFileContent,
  storeUploadedImages,
  productController.createProductWithImages,
);

// ============================================================================
// Example 4: Updating Product Images
// ============================================================================

/**
 * Update product images
 * Route: PUT /api/v1/products/:id/images
 */
const updateProductImages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { deleteOld } = req.body; // Boolean flag

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Step 1: Delete old images if requested
    if (deleteOld && product.images.length > 0) {
      const { deleteMultipleFromCloudinary } = require("./config/cloudinary");
      const publicIds = product.images.map((img) => img.publicId);
      await deleteMultipleFromCloudinary(publicIds);
    }

    // Step 2: Use uploaded images from middleware
    const newImages = req.uploadedImages;

    // Step 3: Update product
    if (deleteOld) {
      product.images = newImages;
    } else {
      product.images.push(...newImages);
    }

    await product.save();

    res.json({
      success: true,
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// Example 5: Frontend Integration (React)
// ============================================================================

/**
 * React component for uploading product images
 */
const ProductImageUpload = () => {
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadedImages, setUploadedImages] = useState([]);

  const handleFileChange = (e) => {
    const selectedFiles = Array.from(e.target.files);

    // Validate on client side
    const validFiles = selectedFiles.filter((file) => {
      const isValidType = ["image/jpeg", "image/png", "image/webp"].includes(
        file.type,
      );
      const isValidSize = file.size <= 5 * 1024 * 1024; // 5MB
      return isValidType && isValidSize;
    });

    setFiles(validFiles);
  };

  const uploadImages = async () => {
    setUploading(true);

    const formData = new FormData();
    files.forEach((file) => {
      formData.append("images", file);
    });

    try {
      const response = await fetch("/api/v1/uploads/products", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
        body: formData,
      });

      const result = await response.json();

      if (result.success) {
        setUploadedImages(result.data);
        console.log("Uploaded images:", result.data);
      } else {
        console.error("Upload failed:", result.message);
      }
    } catch (error) {
      console.error("Upload error:", error);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div>
      <input
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        disabled={uploading}
      />
      <button onClick={uploadImages} disabled={uploading || files.length === 0}>
        {uploading ? "Uploading..." : `Upload ${files.length} images`}
      </button>

      {uploadedImages.length > 0 && (
        <div>
          <h3>Uploaded Images:</h3>
          {uploadedImages.map((img, index) => (
            <div key={img.publicId}>
              <img src={img.url} alt={`Product ${index + 1}`} width="200" />
              <p>{img.isPrimary && "⭐ Primary"}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// Example 6: Complete Product Creation Flow
// ============================================================================

/**
 * Complete flow: Create product with images in frontend
 */
const createProductComplete = async (productData, imageFiles) => {
  try {
    // Step 1: Upload images
    const formData = new FormData();
    imageFiles.forEach((file) => formData.append("images", file));

    const uploadResponse = await fetch("/api/v1/uploads/products", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    const uploadResult = await uploadResponse.json();

    if (!uploadResult.success) {
      throw new Error("Image upload failed");
    }

    // Step 2: Create product with image URLs
    const productResponse = await fetch("/api/v1/products", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        ...productData,
        images: uploadResult.data,
      }),
    });

    const productResult = await productResponse.json();

    return productResult;
  } catch (error) {
    console.error("Product creation failed:", error);
    throw error;
  }
};

// ============================================================================
// Example 7: Cleanup on Product Deletion
// ============================================================================

/**
 * Delete product and its images
 * Route: DELETE /api/v1/products/:id
 */
const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;

    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    // Step 1: Delete images from Cloudinary
    if (product.images.length > 0) {
      const { deleteMultipleFromCloudinary } = require("./config/cloudinary");
      const publicIds = product.images.map((img) => img.publicId);
      await deleteMultipleFromCloudinary(publicIds);
    }

    // Step 2: Delete product from database
    await product.deleteOne();

    res.json({
      success: true,
      message: "Product and images deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// Example 8: Get Product with Optimized Images
// ============================================================================

/**
 * Get product with optimized image URLs for different use cases
 */
const getProductWithOptimizedImages = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await Product.findById(id);

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    const { getOptimizedUrl } = require("./config/cloudinary");

    // Create different image sizes
    const productData = product.toObject();
    productData.images = product.images.map((img) => ({
      original: img.url,
      publicId: img.publicId,
      thumbnail: getOptimizedUrl(img.publicId, {
        transformation: [{ width: 200, height: 200, crop: "fill" }],
      }),
      medium: getOptimizedUrl(img.publicId, {
        transformation: [{ width: 600, height: 600, crop: "limit" }],
      }),
      large: getOptimizedUrl(img.publicId, {
        transformation: [{ width: 1200, height: 1200, crop: "limit" }],
      }),
      isPrimary: img.isPrimary,
    }));

    res.json({
      success: true,
      data: productData,
    });
  } catch (error) {
    next(error);
  }
};

// ============================================================================
// Example 9: Model Schema Update
// ============================================================================

/**
 * Update Product model schema to include images
 */
const mongoose = require("mongoose");

const imageSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      required: true,
    },
    publicId: {
      type: String,
      required: true,
    },
    isPrimary: {
      type: Boolean,
      default: false,
    },
  },
  { _id: false },
);

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
    },
    description: String,
    price: {
      type: Number,
      required: true,
    },
    images: [imageSchema],
    category: String,
    stock: Number,
    // ... other fields
  },
  {
    timestamps: true,
  },
);

// Virtual to get primary image
productSchema.virtual("primaryImage").get(function () {
  return this.images.find((img) => img.isPrimary) || this.images[0];
});

module.exports = mongoose.model("Product", productSchema);

// ============================================================================
// Export for use in your controllers
// ============================================================================

module.exports = {
  createProductWithImages,
  updateProductImages,
  deleteProduct,
  getProductWithOptimizedImages,
  storeUploadedImages,
};
