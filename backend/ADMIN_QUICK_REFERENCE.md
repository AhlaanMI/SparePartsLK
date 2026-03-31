# Admin Dashboard - Quick Reference

## 🚀 Quick Start

### 1. Get Admin Token

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"yourpassword"}'
```

Save the token from response.

### 2. Test Admin Access

```bash
export TOKEN="your_admin_token_here"

curl -X GET http://localhost:5000/api/v1/admin/dashboard/overview \
  -H "Authorization: Bearer $TOKEN"
```

---

## 📊 Dashboard Analytics

```bash
# Overview (all key metrics)
GET /api/v1/admin/dashboard/overview

# Sales analytics
GET /api/v1/admin/dashboard/sales?period=30days

# User analytics
GET /api/v1/admin/dashboard/users

# Inventory analytics
GET /api/v1/admin/dashboard/inventory
```

---

## 📦 Product Management

```bash
# List products with filters
GET /api/v1/admin/products?page=1&limit=20&search=brake&sortBy=price

# Bulk update
PUT /api/v1/admin/products/bulk
Body: {
  "productIds": ["id1", "id2"],
  "updates": {"status": "active"}
}

# Bulk delete
DELETE /api/v1/admin/products/bulk
Body: {"productIds": ["id1", "id2"]}

# Create product (existing route)
POST /api/v1/products

# Edit product (existing route)
PUT /api/v1/products/:id

# Delete product (existing route)
DELETE /api/v1/products/:id
```

---

## 📋 Order Management

```bash
# Get order details
GET /api/v1/admin/orders/:id

# Bulk update status
PUT /api/v1/admin/orders/bulk-status
Body: {
  "orderIds": ["id1", "id2"],
  "status": "processing"
}

# List all orders (existing route)
GET /api/v1/orders/admin/all?page=1&status=pending

# Order statistics (existing route)
GET /api/v1/orders/admin/stats

# Update single order (existing route)
PUT /api/v1/orders/:id/status
Body: {"status": "shipped"}
```

---

## 🏷️ Category Management

```bash
# List with product counts
GET /api/v1/admin/categories/detailed

# Reorder categories
PUT /api/v1/admin/categories/reorder
Body: {
  "categoryOrder": [
    {"id": "cat1", "order": 1},
    {"id": "cat2", "order": 2}
  ]
}

# Create category (existing route)
POST /api/v1/categories
Body: {"name": "New Category"}

# Edit category (existing route)
PUT /api/v1/categories/:id

# Delete category (existing route)
DELETE /api/v1/categories/:id
```

---

## 👥 User Management

```bash
# List users
GET /api/v1/admin/users?page=1&role=customer&isActive=true

# Deactivate user
PUT /api/v1/admin/users/:id/status
Body: {"isActive": false}

# Change user role
PUT /api/v1/admin/users/:id/role
Body: {"role": "admin"}
```

---

## 🔒 Authorization

### All Admin Routes Require:

1. **Valid JWT Token** in Authorization header
2. **Admin Role** (`role: "admin"`)

### Error Responses:

- `401` - No token or invalid token
- `403` - Valid token but not admin role
- `404` - Resource not found
- `400` - Bad request (invalid data)

---

## ⚡ Order Statuses

Valid values for order status updates:

- `pending`
- `confirmed`
- `processing`
- `shipped`
- `delivered`
- `cancelled`
- `refunded`

---

## 🔑 User Roles

- `admin` - Full system access
- `customer` - Customer-only access

---

## 📱 Frontend Integration Example

```javascript
// Admin API wrapper
class AdminAPI {
  constructor(token) {
    this.token = token;
    this.base = "/api/v1/admin";
  }

  headers() {
    return {
      Authorization: `Bearer ${this.token}`,
      "Content-Type": "application/json",
    };
  }

  async getDashboard() {
    const res = await fetch(`${this.base}/dashboard/overview`, {
      headers: this.headers(),
    });
    return res.json();
  }

  async getProducts(filters) {
    const params = new URLSearchParams(filters);
    const res = await fetch(`${this.base}/products?${params}`, {
      headers: this.headers(),
    });
    return res.json();
  }

  async bulkUpdateOrders(orderIds, status) {
    const res = await fetch(`${this.base}/orders/bulk-status`, {
      method: "PUT",
      headers: this.headers(),
      body: JSON.stringify({ orderIds, status }),
    });
    return res.json();
  }
}

// Usage
const api = new AdminAPI(userToken);
const dashboard = await api.getDashboard();
```

---

## 🧪 Testing Authorization

```bash
# Test 1: No token (should fail with 401)
curl -X GET http://localhost:5000/api/v1/admin/dashboard/overview

# Test 2: Customer token (should fail with 403)
curl -X GET http://localhost:5000/api/v1/admin/dashboard/overview \
  -H "Authorization: Bearer $CUSTOMER_TOKEN"

# Test 3: Admin token (should succeed)
curl -X GET http://localhost:5000/api/v1/admin/dashboard/overview \
  -H "Authorization: Bearer $ADMIN_TOKEN"
```

---

## 📚 Documentation

- **Complete API Docs**: [ADMIN_API.md](./ADMIN_API.md)
- **Authorization Guide**: [ROLE_BASED_AUTHORIZATION.md](./ROLE_BASED_AUTHORIZATION.md)
- **Implementation Summary**: [ADMIN_DASHBOARD_SUMMARY.md](./ADMIN_DASHBOARD_SUMMARY.md)

---

## 🎯 Common Tasks

### Create First Admin User

```javascript
// Run in MongoDB shell or create a script
db.users.updateOne({ email: "your@email.com" }, { $set: { role: "admin" } });
```

### Get Dashboard Data

```bash
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview" \
  -H "Authorization: Bearer $TOKEN" | jq
```

### Bulk Update Products to Active

```bash
curl -X PUT "http://localhost:5000/api/v1/admin/products/bulk" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "productIds": ["id1", "id2", "id3"],
    "updates": {"status": "active", "featured": true}
  }'
```

### Process Pending Orders

```bash
curl -X PUT "http://localhost:5000/api/v1/admin/orders/bulk-status" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "orderIds": ["order1", "order2"],
    "status": "processing"
  }'
```

---

## ⚠️ Important Notes

1. **Always use HTTPS in production**
2. **Store JWT_SECRET securely** (min 32 characters)
3. **Set appropriate token expiration** (shorter for admins)
4. **Monitor admin actions** (implement audit logging)
5. **Backup database regularly**
6. **Test authorization thoroughly before deployment**

---

## 🐛 Troubleshooting

**Problem**: "Access denied. No token provided"  
**Solution**: Add `Authorization: Bearer YOUR_TOKEN` header

**Problem**: "Role 'customer' is not authorized"  
**Solution**: User needs admin role. Update in database.

**Problem**: "Token has expired"  
**Solution**: Login again to get new token

**Problem**: "Your account has been deactivated"  
**Solution**: Reactivate account via admin panel

---

## ✅ Status

**Implementation**: Complete  
**Authorization**: Role-based (admin only)  
**Testing**: Ready  
**Production**: Needs environment configuration

---

**Last Updated**: 2026-03-15
