# Image Upload API Documentation

## Overview

Secure image upload system using Multer for file handling and Cloudinary for cloud storage. Supports single and multiple image uploads with automatic optimization.

## Features

- ✅ Multiple image upload support
- ✅ Cloud storage (Cloudinary CDN)
- ✅ Automatic image optimization (WebP conversion)
- ✅ Dimension and size validation
- ✅ MIME type verification
- ✅ Rate limiting
- ✅ Admin-only access
- ✅ Secure URL generation
- ✅ Batch delete operations

## Configuration

### Environment Variables

Add to your `.env` file:

```env
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Get credentials from [Cloudinary Dashboard](https://cloudinary.com/console)

## API Endpoints

### 1. Upload Single Image

**POST** `/api/v1/uploads/image`

**Authentication**: Required (Admin only)

**Body** (multipart/form-data):

```
image: [File] - Image file (required)
folder: [String] - Cloudinary folder name (optional, default: "products")
```

**Response**:

```json
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/...",
    "publicId": "products/abc123",
    "width": 1200,
    "height": 1200,
    "format": "webp",
    "size": 245678
  }
}
```

**Example**:

```bash
curl -X POST http://localhost:5000/api/v1/uploads/image \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "image=@product.jpg" \
  -F "folder=products"
```

---

### 2. Upload Multiple Images

**POST** `/api/v1/uploads/images`

**Authentication**: Required (Admin only)

**Body** (multipart/form-data):

```
images: [File[]] - Multiple image files (max 10)
folder: [String] - Cloudinary folder name (optional)
```

**Response**:

```json
{
  "success": true,
  "count": 3,
  "data": [
    {
      "url": "https://res.cloudinary.com/...",
      "publicId": "products/abc123",
      "width": 1200,
      "height": 1200,
      "format": "webp",
      "size": 245678
    },
    ...
  ]
}
```

**Example**:

```bash
curl -X POST http://localhost:5000/api/v1/uploads/images \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "images=@image1.jpg" \
  -F "images=@image2.jpg" \
  -F "images=@image3.jpg"
```

---

### 3. Upload Product Images

**POST** `/api/v1/uploads/products`

**Authentication**: Required (Admin only)

Specialized endpoint for product images with optimized settings. First image is marked as primary.

**Body** (multipart/form-data):

```
images: [File[]] - Multiple product images (max 10)
```

**Response**:

```json
{
  "success": true,
  "message": "Product images uploaded successfully",
  "count": 3,
  "data": [
    {
      "url": "https://res.cloudinary.com/...",
      "publicId": "products/xyz789",
      "width": 1200,
      "height": 1200,
      "format": "webp",
      "size": 234567,
      "isPrimary": true
    },
    ...
  ]
}
```

---

### 4. Delete Single Image

**DELETE** `/api/v1/uploads/image/:publicId`

**Authentication**: Required (Admin only)

**Parameters**:

- `publicId`: Cloudinary public ID (URL encoded for nested paths)

**Example**:

```bash
# For publicId: "products/abc123"
curl -X DELETE "http://localhost:5000/api/v1/uploads/image/products/abc123" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Response**:

```json
{
  "success": true,
  "message": "Image deleted successfully"
}
```

---

### 5. Delete Multiple Images

**POST** `/api/v1/uploads/delete-many`

**Authentication**: Required (Admin only)

**Body**:

```json
{
  "publicIds": ["products/abc123", "products/xyz789"]
}
```

**Response**:

```json
{
  "success": true,
  "message": "Images deleted successfully",
  "deleted": 2
}
```

---

### 6. Get Optimized Image URL

**GET** `/api/v1/uploads/optimize`

**Authentication**: Not required (Public)

Generate optimized image URLs with custom dimensions and quality.

**Query Parameters**:

- `publicId`: Image public ID (required)
- `width`: Desired width in pixels (optional)
- `height`: Desired height in pixels (optional)
- `quality`: Quality setting (optional, default: "auto:eco")

**Example**:

```bash
curl "http://localhost:5000/api/v1/uploads/optimize?publicId=products/abc123&width=400&height=400&quality=auto:good"
```

**Response**:

```json
{
  "success": true,
  "data": {
    "url": "https://res.cloudinary.com/.../w_400,h_400,c_limit,q_auto:good/...",
    "publicId": "products/abc123"
  }
}
```

---

## File Requirements

### Allowed Formats

- JPEG/JPG
- PNG
- WebP
- GIF

### Size Limits

- **Maximum file size**: 5MB per image
- **Minimum dimensions**: 200x200 pixels
- **Maximum dimensions**: 5000x5000 pixels

### Rate Limits

- **50 uploads** per 15-minute window per IP/user
- Applies to all upload endpoints

---

## Error Responses

### 400 Bad Request

```json
{
  "success": false,
  "message": "No files uploaded"
}
```

### 401 Unauthorized

```json
{
  "success": false,
  "message": "Not authorized to access this route"
}
```

### 403 Forbidden

```json
{
  "success": false,
  "message": "Admin access required"
}
```

### 413 Payload Too Large

```json
{
  "success": false,
  "message": "File too large"
}
```

### 429 Too Many Requests

```json
{
  "success": false,
  "message": "Too many uploads. Please try again later."
}
```

---

## Image Optimization

All uploaded images are automatically:

1. **Converted to WebP** format (smaller size, better quality)
2. **Limited to 1200x1200px** (maintains aspect ratio)
3. **Optimized quality** ("auto:good" setting)
4. **Stripped of metadata** (EXIF data removed)

### Cloudinary Transformations

Images are stored with these transformations:

```javascript
{
  width: 1200,
  height: 1200,
  crop: "limit",
  quality: "auto:good",
  format: "webp"
}
```

---

## Integration Example

### Frontend (JavaScript/React)

```javascript
// Upload single image
const uploadImage = async (file) => {
  const formData = new FormData();
  formData.append("image", file);
  formData.append("folder", "products");

  const response = await fetch("/api/v1/uploads/image", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  return response.json();
};

// Upload multiple images
const uploadMultipleImages = async (files) => {
  const formData = new FormData();
  files.forEach((file) => {
    formData.append("images", file);
  });

  const response = await fetch("/api/v1/uploads/images", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: formData,
  });

  return response.json();
};

// Get optimized URL
const getOptimizedUrl = async (publicId, width, height) => {
  const params = new URLSearchParams({ publicId, width, height });
  const response = await fetch(`/api/v1/uploads/optimize?${params}`);
  return response.json();
};
```

### Using in Product Model

```javascript
const productSchema = new mongoose.Schema({
  name: String,
  images: [
    {
      url: String,
      publicId: String,
      isPrimary: { type: Boolean, default: false },
    },
  ],
  // ... other fields
});

// When creating product with images
const uploadResult = await uploadProductImages(imageFiles);
const product = await Product.create({
  name: "Product Name",
  images: uploadResult.data,
  // ... other data
});
```

---

## Security Features

✅ **File Type Validation**: Only accepts image formats  
✅ **Size Limits**: Prevents oversized uploads  
✅ **Rate Limiting**: Prevents abuse  
✅ **Authentication**: Admin-only access  
✅ **Content Validation**: Verifies actual file content with Sharp  
✅ **Memory Storage**: No temp files on disk  
✅ **HTTPS Only**: Secure URLs  
✅ **Metadata Stripping**: Removes EXIF data

See [UPLOAD_SECURITY.md](./UPLOAD_SECURITY.md) for detailed security information.

---

## Troubleshooting

### Upload fails with "Invalid file type"

- Ensure file is a valid image format (JPEG, PNG, WebP, GIF)
- Check file extension matches actual content

### Upload fails with "File too large"

- Maximum size is 5MB per file
- Compress image before uploading

### 429 Rate Limit Error

- Wait 15 minutes before retrying
- Reduce upload frequency

### Images not appearing

- Check Cloudinary credentials in `.env`
- Verify Cloudinary dashboard for uploaded files
- Check network/firewall settings

### Delete operation fails

- Ensure public ID is URL-encoded
- Verify image exists in Cloudinary
- Check admin permissions

---

## Testing

```bash
# Install dependencies
npm install

# Set environment variables
cp .env.example .env
# Edit .env with your Cloudinary credentials

# Start server
npm run dev

# Test upload (requires admin token)
curl -X POST http://localhost:5000/api/v1/uploads/image \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -F "image=@test.jpg"
```

---

## Best Practices

1. **Always validate on frontend** before upload
2. **Show upload progress** for better UX
3. **Implement retry logic** for failed uploads
4. **Cache optimized URLs** to reduce API calls
5. **Delete old images** when updating products
6. **Use appropriate quality settings** based on use case
7. **Implement lazy loading** for image galleries
8. **Use responsive images** with multiple sizes

---

## License

ISC
