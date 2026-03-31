# Admin Dashboard API Documentation

## Overview

Comprehensive backend APIs for the admin dashboard with advanced analytics, product management, order management, category management, and user management capabilities.

**Authentication Required**: All admin routes require JWT authentication with admin role.

---

## Table of Contents

1. [Authentication & Authorization](#authentication--authorization)
2. [Dashboard Analytics](#dashboard-analytics)
3. [Product Management](#product-management)
4. [Order Management](#order-management)
5. [Category Management](#category-management)
6. [User Management](#user-management)

---

## Authentication & Authorization

### Headers Required

```
Authorization: Bearer YOUR_JWT_TOKEN
```

### Access Control

All admin routes are protected by:

1. **Authentication Middleware** (`auth`) - Verifies JWT token
2. **Authorization Middleware** (`authorize(ROLES.ADMIN)`) - Checks admin role

Only users with `role: "admin"` can access these endpoints.

---

## Dashboard Analytics

### 1. Get Dashboard Overview

**GET** `/api/v1/admin/dashboard/overview`

Get comprehensive dashboard statistics including orders, revenue, users, and recent activity.

**Query Parameters:**

- `startDate` (optional) - Filter start date (ISO 8601)
- `endDate` (optional) - Filter end date (ISO 8601)

**Response:**

```json
{
  "success": true,
  "message": "Dashboard data retrieved successfully",
  "data": {
    "stats": {
      "totalOrders": 1523,
      "totalRevenue": 4567890,
      "totalUsers": 892,
      "totalProducts": 456,
      "pendingOrders": 23
    },
    "recentOrders": [
      {
        "_id": "order_id",
        "orderNumber": "ORD-2024-001234",
        "totalAmount": 15000,
        "status": "pending",
        "createdAt": "2024-03-15T10:30:00Z",
        "user": {
          "name": "John Doe",
          "email": "john@example.com"
        }
      }
    ],
    "topProducts": [
      {
        "name": "Brake Pads",
        "totalSold": 145,
        "revenue": 725000,
        "image": "https://..."
      }
    ],
    "ordersByStatus": {
      "pending": 23,
      "processing": 45,
      "shipped": 67,
      "delivered": 1234,
      "cancelled": 34
    },
    "revenueChart": [
      {
        "_id": "2024-03-15",
        "revenue": 125000,
        "orders": 12
      }
    ]
  }
}
```

**Example:**

```bash
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview?startDate=2024-03-01&endDate=2024-03-31" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

### 2. Get Sales Analytics

**GET** `/api/v1/admin/dashboard/sales`

Detailed sales analytics with product and category performance.

**Query Parameters:**

- `period` - Time period: `7days`, `30days`, `90days` (default: `30days`)
- `startDate` (optional) - Custom start date
- `endDate` (optional) - Custom end date

**Response:**

```json
{
  "success": true,
  "message": "Sales analytics retrieved successfully",
  "data": {
    "salesOverTime": [
      {
        "_id": "2024-03-15",
        "totalSales": 125000,
        "orderCount": 12,
        "avgOrderValue": 10416.67
      }
    ],
    "productPerformance": [
      {
        "name": "Brake Pads",
        "quantity": 145,
        "revenue": 725000,
        "orders": 89,
        "avgPrice": 5000
      }
    ],
    "categoryPerformance": [
      {
        "name": "Brakes",
        "revenue": 1250000,
        "quantity": 456,
        "orders": 234
      }
    ],
    "summary": {
      "totalRevenue": 3750000,
      "totalOrders": 567,
      "avgOrderValue": 6613.76
    }
  }
}
```

**Example:**

```bash
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/sales?period=30days" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

### 3. Get User Analytics

**GET** `/api/v1/admin/dashboard/users`

User statistics, top customers, and growth metrics.

**Response:**

```json
{
  "success": true,
  "message": "User analytics retrieved successfully",
  "data": {
    "stats": {
      "totalUsers": 892,
      "newUsersThisMonth": 45,
      "activeUsers": 234
    },
    "topCustomers": [
      {
        "name": "Jane Smith",
        "email": "jane@example.com",
        "totalSpent": 250000,
        "orderCount": 23,
        "avgOrderValue": 10869.57
      }
    ],
    "userGrowth": [
      {
        "_id": "2024-03",
        "count": 45
      }
    ]
  }
}
```

---

### 4. Get Inventory Analytics

**GET** `/api/v1/admin/dashboard/inventory`

Inventory status, low stock alerts, and category distribution.

**Response:**

```json
{
  "success": true,
  "message": "Inventory analytics retrieved successfully",
  "data": {
    "stats": {
      "totalProducts": 456,
      "lowStockCount": 23,
      "outOfStockCount": 12,
      "totalStockValue": 12500000
    },
    "lowStockProducts": [
      {
        "name": "Air Filter",
        "stock": 5,
        "price": 3500
      }
    ],
    "outOfStockProducts": [
      {
        "name": "Oil Filter",
        "price": 2500
      }
    ],
    "categoryDistribution": [
      {
        "name": "Brakes",
        "count": 89,
        "totalStock": 456
      }
    ]
  }
}
```

---

## Product Management

### 1. Get All Products (Admin View)

**GET** `/api/v1/admin/products`

Get all products with advanced filtering and pagination (includes inactive products).

**Query Parameters:**

- `page` (default: 1) - Page number
- `limit` (default: 20) - Items per page
- `search` - Search by name or part number
- `category` - Filter by category ID
- `status` - Filter by status
- `sortBy` (default: `createdAt`) - Sort field
- `order` (default: `desc`) - Sort order: `asc` or `desc`

**Response:**

```json
{
  "success": true,
  "message": "Products retrieved successfully",
  "data": {
    "products": [
      {
        "_id": "product_id",
        "name": "Brake Pads",
        "partNumber": "BP-12345",
        "price": 5000,
        "stock": 45,
        "category": {
          "_id": "cat_id",
          "name": "Brakes"
        },
        "images": [],
        "status": "active",
        "createdAt": "2024-03-01T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 456,
      "pages": 23
    }
  }
}
```

**Example:**

```bash
curl -X GET "http://localhost:5000/api/v1/admin/products?page=1&limit=20&search=brake&sortBy=price&order=asc" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

### 2. Bulk Update Products

**PUT** `/api/v1/admin/products/bulk`

Update multiple products at once.

**Request Body:**

```json
{
  "productIds": ["id1", "id2", "id3"],
  "updates": {
    "status": "active",
    "discount": 10
  }
}
```

**Response:**

```json
{
  "success": true,
  "message": "3 products updated successfully",
  "data": {
    "modifiedCount": 3
  }
}
```

---

### 3. Bulk Delete Products

**DELETE** `/api/v1/admin/products/bulk`

Delete multiple products at once.

**Request Body:**

```json
{
  "productIds": ["id1", "id2", "id3"]
}
```

**Response:**

```json
{
  "success": true,
  "message": "3 products deleted successfully",
  "data": {
    "deletedCount": 3
  }
}
```

---

## Order Management

### 1. Get Order Details

**GET** `/api/v1/admin/orders/:id`

Get complete order information with user and product details.

**Response:**

```json
{
  "success": true,
  "message": "Order retrieved successfully",
  "data": {
    "_id": "order_id",
    "orderNumber": "ORD-2024-001234",
    "user": {
      "name": "John Doe",
      "email": "john@example.com",
      "phone": "+94771234567"
    },
    "items": [
      {
        "product": {
          "name": "Brake Pads",
          "partNumber": "BP-12345",
          "images": []
        },
        "quantity": 2,
        "price": 5000,
        "subtotal": 10000
      }
    ],
    "shippingAddress": {
      "street": "123 Main St",
      "city": "Colombo",
      "district": "Colombo",
      "postalCode": "10100"
    },
    "paymentMethod": "cash_on_delivery",
    "totalAmount": 11500,
    "status": "pending",
    "statusHistory": [],
    "createdAt": "2024-03-15T10:30:00Z"
  }
}
```

---

### 2. Bulk Update Order Status

**PUT** `/api/v1/admin/orders/bulk-status`

Update status for multiple orders simultaneously.

**Request Body:**

```json
{
  "orderIds": ["id1", "id2", "id3"],
  "status": "processing"
}
```

**Valid Status Values:**

- `pending`
- `confirmed`
- `processing`
- `shipped`
- `delivered`
- `cancelled`
- `refunded`

**Response:**

```json
{
  "success": true,
  "message": "3 orders updated to processing",
  "data": {
    "modifiedCount": 3
  }
}
```

---

## Category Management

### 1. Get Categories (Detailed)

**GET** `/api/v1/admin/categories/detailed`

Get all categories with product counts.

**Response:**

```json
{
  "success": true,
  "message": "Categories retrieved successfully",
  "data": [
    {
      "_id": "cat_id",
      "name": "Brakes",
      "description": "Brake system parts",
      "parent": null,
      "isActive": true,
      "productCount": 89,
      "createdAt": "2024-01-15T10:00:00Z"
    }
  ]
}
```

---

### 2. Reorder Categories

**PUT** `/api/v1/admin/categories/reorder`

Change category display order.

**Request Body:**

```json
{
  "categoryOrder": [
    { "id": "cat_id_1", "order": 1 },
    { "id": "cat_id_2", "order": 2 },
    { "id": "cat_id_3", "order": 3 }
  ]
}
```

**Response:**

```json
{
  "success": true,
  "message": "Categories reordered successfully"
}
```

---

## User Management

### 1. Get All Users

**GET** `/api/v1/admin/users`

Get all users with filtering and pagination.

**Query Parameters:**

- `page` (default: 1) - Page number
- `limit` (default: 20) - Items per page
- `search` - Search by name or email
- `role` - Filter by role: `admin` or `customer`
- `isActive` - Filter by status: `true` or `false`
- `sortBy` (default: `createdAt`) - Sort field
- `order` (default: `desc`) - Sort order

**Response:**

```json
{
  "success": true,
  "message": "Users retrieved successfully",
  "data": {
    "users": [
      {
        "_id": "user_id",
        "name": "John Doe",
        "email": "john@example.com",
        "role": "customer",
        "isActive": true,
        "isEmailVerified": true,
        "createdAt": "2024-01-15T10:00:00Z"
      }
    ],
    "pagination": {
      "page": 1,
      "limit": 20,
      "total": 892,
      "pages": 45
    }
  }
}
```

**Example:**

```bash
curl -X GET "http://localhost:5000/api/v1/admin/users?role=customer&isActive=true&page=1" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

---

### 2. Update User Status

**PUT** `/api/v1/admin/users/:id/status`

Activate or deactivate a user account.

**Request Body:**

```json
{
  "isActive": false
}
```

**Response:**

```json
{
  "success": true,
  "message": "User deactivated successfully",
  "data": {
    "_id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "isActive": false
  }
}
```

---

### 3. Update User Role

**PUT** `/api/v1/admin/users/:id/role`

Change a user's role (promote to admin or demote to customer).

**Request Body:**

```json
{
  "role": "admin"
}
```

**Valid Roles:**

- `admin`
- `customer`

**Response:**

```json
{
  "success": true,
  "message": "User role updated to admin",
  "data": {
    "_id": "user_id",
    "name": "John Doe",
    "email": "john@example.com",
    "role": "admin"
  }
}
```

---

## Error Responses

### 401 Unauthorized

```json
{
  "success": false,
  "message": "Access denied. No token provided."
}
```

### 403 Forbidden

```json
{
  "success": false,
  "message": "Role 'customer' is not authorized to access this resource."
}
```

### 404 Not Found

```json
{
  "success": false,
  "message": "Order not found"
}
```

### 400 Bad Request

```json
{
  "success": false,
  "message": "Product IDs array is required"
}
```

---

## Integration Examples

### JavaScript/React

```javascript
// Admin API Service
class AdminAPI {
  constructor(token) {
    this.token = token;
    this.baseURL = "/api/v1/admin";
  }

  // Dashboard
  async getDashboardOverview(startDate, endDate) {
    const params = new URLSearchParams();
    if (startDate) params.append("startDate", startDate);
    if (endDate) params.append("endDate", endDate);

    const response = await fetch(
      `${this.baseURL}/dashboard/overview?${params}`,
      {
        headers: { Authorization: `Bearer ${this.token}` },
      },
    );
    return response.json();
  }

  // Products
  async getProducts(filters) {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${this.baseURL}/products?${params}`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    return response.json();
  }

  async bulkUpdateProducts(productIds, updates) {
    const response = await fetch(`${this.baseURL}/products/bulk`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ productIds, updates }),
    });
    return response.json();
  }

  // Orders
  async getOrderDetails(orderId) {
    const response = await fetch(`${this.baseURL}/orders/${orderId}`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    return response.json();
  }

  async bulkUpdateOrderStatus(orderIds, status) {
    const response = await fetch(`${this.baseURL}/orders/bulk-status`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ orderIds, status }),
    });
    return response.json();
  }

  // Users
  async getUsers(filters) {
    const params = new URLSearchParams(filters);
    const response = await fetch(`${this.baseURL}/users?${params}`, {
      headers: { Authorization: `Bearer ${this.token}` },
    });
    return response.json();
  }

  async updateUserStatus(userId, isActive) {
    const response = await fetch(`${this.baseURL}/users/${userId}/status`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ isActive }),
    });
    return response.json();
  }
}

// Usage
const adminAPI = new AdminAPI(userToken);

// Load dashboard
const dashboard = await adminAPI.getDashboardOverview();

// Get products with filters
const products = await adminAPI.getProducts({
  page: 1,
  limit: 20,
  search: "brake",
  category: "cat_id",
});

// Bulk update order status
await adminAPI.bulkUpdateOrderStatus(["id1", "id2"], "processing");
```

---

## Testing

### Using cURL

```bash
# Set your admin token
TOKEN="your_admin_jwt_token"

# Dashboard Overview
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview" \
  -H "Authorization: Bearer $TOKEN"

# Get Products
curl -X GET "http://localhost:5000/api/v1/admin/products?page=1&limit=10" \
  -H "Authorization: Bearer $TOKEN"

# Bulk Update Products
curl -X PUT "http://localhost:5000/api/v1/admin/products/bulk" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productIds": ["id1", "id2"],
    "updates": {"status": "active"}
  }'

# Get Users
curl -X GET "http://localhost:5000/api/v1/admin/users?role=customer" \
  -H "Authorization: Bearer $TOKEN"

# Update User Role
curl -X PUT "http://localhost:5000/api/v1/admin/users/USER_ID/role" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"role": "admin"}'
```

---

## Performance Optimization

1. **Parallel Queries**: Dashboard endpoints use `Promise.all()` for concurrent database queries
2. **Aggregation Pipeline**: Complex analytics use MongoDB aggregation for efficiency
3. **Pagination**: All list endpoints support pagination to reduce payload size
4. **Lean Queries**: Uses `.lean()` for read-only operations
5. **Indexing**: Ensure indexes on frequently queried fields (category, status, createdAt)

---

## Best Practices

1. **Rate Limiting**: Implement stricter rate limits for admin endpoints
2. **Audit Logging**: Log all admin actions for security and compliance
3. **IP Whitelisting**: Consider restricting admin access to specific IPs
4. **Two-Factor Authentication**: Require 2FA for admin accounts
5. **Session Management**: Implement shorter token expiry for admin sessions
6. **Data Export**: Add CSV/Excel export functionality for reports
7. **Caching**: Cache dashboard analytics with Redis for better performance

---

## Security Notes

- All routes require valid JWT token with admin role
- Unauthorized access attempts are logged
- Rate limiting applied (100 requests per 15 minutes by default)
- CORS configured for trusted origins only
- MongoDB injection prevention via sanitization
- XSS protection via Helmet

See [ROLE_BASED_AUTHORIZATION.md](./ROLE_BASED_AUTHORIZATION.md) for detailed security implementation.
