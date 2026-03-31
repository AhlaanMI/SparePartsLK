# Role-Based Authorization Implementation

## Overview

This document explains the complete implementation of role-based access control (RBAC) in the application, including authentication flow, authorization middleware, and security best practices.

---

## Table of Contents

1. [Architecture](#architecture)
2. [User Roles](#user-roles)
3. [Authentication Flow](#authentication-flow)
4. [Authorization Middleware](#authorization-middleware)
5. [Implementation Details](#implementation-details)
6. [Route Protection](#route-protection)
7. [Security Features](#security-features)
8. [Testing Authorization](#testing-authorization)

---

## Architecture

The authorization system follows a layered approach:

```
Client Request
    ↓
JWT Token (Authorization Header)
    ↓
Auth Middleware (Verify Token)
    ↓
User Object Attached to Request
    ↓
Authorization Middleware (Check Role)
    ↓
Route Handler
```

---

## User Roles

### Role Definitions

The system supports two primary roles defined in `/utils/constants.js`:

```javascript
const ROLES = {
  ADMIN: "admin",
  CUSTOMER: "customer",
};
```

### Role Capabilities

#### **Admin Role**

- Full system access
- Manage products (create, edit, delete)
- Manage orders (view all, update status)
- Manage categories (create, edit, delete)
- Manage users (view, activate/deactivate, change roles)
- View analytics and reports
- Upload images
- Access admin dashboard

#### **Customer Role**

- View products
- Add items to cart
- Place orders
- View own orders
- Cancel own orders
- Update own profile
- Manage addresses

### Role Assignment

Roles are stored in the User model:

```javascript
// User Schema
role: {
  type: String,
  enum: Object.values(ROLES),
  default: ROLES.CUSTOMER,
}
```

**Default**: All new users are assigned `customer` role by default.

---

## Authentication Flow

### 1. User Registration/Login

```javascript
// User registers or logs in
POST /api/v1/auth/register
POST /api/v1/auth/login

// Response includes JWT token
{
  "success": true,
  "data": {
    "user": { ... },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 2. JWT Token Structure

The JWT token payload contains:

```javascript
{
  id: user._id,           // User ID
  email: user.email,      // User email
  role: user.role,        // User role (admin/customer)
  iat: 1234567890,        // Issued at timestamp
  exp: 1234999999         // Expiration timestamp
}
```

### 3. Token Storage (Client Side)

```javascript
// Store token in localStorage or httpOnly cookie
localStorage.setItem("token", data.token);

// Send token with every request
fetch("/api/v1/admin/dashboard", {
  headers: {
    Authorization: `Bearer ${token}`,
  },
});
```

---

## Authorization Middleware

### File: `/middlewares/auth.js`

The authorization system consists of multiple middleware functions:

### 1. Authentication Middleware (`auth`)

Verifies JWT token and attaches user to request.

```javascript
const auth = async (req, res, next) => {
  try {
    // 1. Extract token from header
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      throw ApiError.unauthorized("Access denied. No token provided.");
    }

    const token = authHeader.split(" ")[1];

    // 2. Verify token
    const decoded = jwt.verify(token, config.jwt.secret);

    // 3. Check if user exists and is active
    const user = await User.findById(decoded.id);
    if (!user) {
      throw ApiError.unauthorized("User no longer exists.");
    }
    if (!user.isActive) {
      throw ApiError.forbidden("Your account has been deactivated.");
    }

    // 4. Check if password was changed after token was issued
    if (user.changedPasswordAfter(decoded.iat)) {
      throw ApiError.unauthorized(
        "Password was recently changed. Please log in again.",
      );
    }

    // 5. Attach user to request object
    req.user = user;
    req.userId = user._id;

    next();
  } catch (error) {
    next(error);
  }
};
```

**Security Features:**

- ✅ Token validation
- ✅ User existence check
- ✅ Active account verification
- ✅ Password change detection
- ✅ Token expiry handling

---

### 2. Authorization Middleware (`authorize`)

Checks if user has required role(s).

```javascript
const authorize = (...roles) => {
  return (req, res, next) => {
    // Check if user is authenticated
    if (!req.user) {
      return next(
        ApiError.unauthorized("You must be logged in to access this resource."),
      );
    }

    // Check if user has required role
    if (!roles.includes(req.user.role)) {
      return next(
        ApiError.forbidden(
          `Role '${req.user.role}' is not authorized to access this resource.`,
        ),
      );
    }

    next();
  };
};
```

**Usage:**

```javascript
// Single role
router.use(auth, authorize(ROLES.ADMIN));

// Multiple roles
router.use(auth, authorize(ROLES.ADMIN, ROLES.MANAGER));
```

---

### 3. Optional Authentication (`optionalAuth`)

Attaches user if token exists, but doesn't require it.

```javascript
const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return next(); // No token, continue without user
    }

    const token = authHeader.split(" ")[1];
    const decoded = jwt.verify(token, config.jwt.secret);
    const user = await User.findById(decoded.id);

    if (user && user.isActive) {
      req.user = user;
      req.userId = user._id;
    }

    next();
  } catch {
    next(); // Invalid token, continue without user
  }
};
```

**Use Cases:**

- Public product listing (show prices based on user tier)
- Conditional features (show "Add to Cart" if logged in)

---

### 4. Email Verification Requirement

```javascript
const requireVerifiedEmail = (req, res, next) => {
  if (!req.user) {
    return next(ApiError.unauthorized("You must be logged in."));
  }

  if (!req.user.isEmailVerified) {
    return next(
      ApiError.forbidden(
        "Please verify your email address to access this resource.",
      ),
    );
  }

  next();
};
```

---

## Implementation Details

### User Model Setup

```javascript
// models/User.js
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  role: {
    type: String,
    enum: ["admin", "customer"],
    default: "customer",
  },
  isActive: {
    type: Boolean,
    default: true,
  },
  isEmailVerified: {
    type: Boolean,
    default: false,
  },
  passwordChangedAt: Date,
  // ... other fields
});

// Method to check if password changed after token was issued
userSchema.methods.changedPasswordAfter = function (JWTTimestamp) {
  if (this.passwordChangedAt) {
    const changedTimestamp = parseInt(
      this.passwordChangedAt.getTime() / 1000,
      10,
    );
    return JWTTimestamp < changedTimestamp;
  }
  return false;
};
```

---

## Route Protection

### Pattern 1: Public Routes

No authentication required.

```javascript
// routes/productRoutes.js
router.get("/", getProducts); // Anyone can view
router.get("/:id", getProduct); // Anyone can view details
```

---

### Pattern 2: Authenticated Routes

Requires login, any role.

```javascript
// routes/orderRoutes.js
router.use(auth); // All routes below require authentication

router.post("/", createOrder); // Any authenticated user
router.get("/", getMyOrders); // View own orders
```

---

### Pattern 3: Admin-Only Routes

Requires admin role.

```javascript
// routes/productRoutes.js
router.use(auth, authorize(ROLES.ADMIN)); // Admin only

router.post("/", createProduct); // Create product
router.put("/:id", updateProduct); // Edit product
router.delete("/:id", deleteProduct); // Delete product
```

---

### Pattern 4: Mixed Access Routes

Different permissions for different endpoints.

```javascript
// routes/categoryRoutes.js

// Public
router.get("/", getCategories);

// Admin only
router.use(auth, authorize(ROLES.ADMIN));
router.post("/", createCategory);
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);
```

---

### Pattern 5: Conditional Authorization

Check role inside controller.

```javascript
// controllers/orderController.js
const getOrder = async (req, res, next) => {
  try {
    const isAdmin = req.user.role === ROLES.ADMIN;

    // Admin can view any order, customer can only view their own
    const order = await orderService.getOrderById(
      req.params.id,
      req.user._id,
      isAdmin,
    );

    successResponse(res, order);
  } catch (error) {
    next(error);
  }
};
```

---

## Security Features

### 1. JWT Secret Management

```javascript
// config/index.js
jwt: {
  secret: process.env.JWT_SECRET,  // Strong secret key (min 32 chars)
  expiresIn: process.env.JWT_EXPIRES_IN || "7d",
}
```

**Best Practices:**

- Use strong, random secret (generate with crypto)
- Store in environment variables, never in code
- Use different secrets for dev/staging/production
- Rotate secrets periodically

---

### 2. Token Expiration

```javascript
// Generate token with expiration
const token = jwt.sign(
  { id: user._id, email: user.email, role: user.role },
  config.jwt.secret,
  { expiresIn: config.jwt.expiresIn },
);
```

**Recommendations:**

- Admin tokens: 1-4 hours (shorter for security)
- Customer tokens: 7-30 days
- Implement refresh tokens for better UX

---

### 3. Password Change Detection

```javascript
// When user changes password
userSchema.pre("save", function (next) {
  if (this.isModified("password") && !this.isNew) {
    this.passwordChangedAt = Date.now() - 1000; // Subtract 1s for token delay
  }
  next();
});

// Invalidate old tokens
if (user.changedPasswordAfter(decoded.iat)) {
  throw ApiError.unauthorized(
    "Password was recently changed. Please log in again.",
  );
}
```

---

### 4. Account Deactivation

```javascript
// Check if user is active
if (!user.isActive) {
  throw ApiError.forbidden("Your account has been deactivated.");
}

// Admin can deactivate users
PUT /api/v1/admin/users/:id/status
{
  "isActive": false
}
```

---

### 5. Rate Limiting

```javascript
// app.js - Global rate limit
app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 100, // 100 requests per window
  }),
);

// Stricter limit for admin routes
const adminLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
});

router.use("/admin", adminLimiter);
```

---

### 6. Input Sanitization

```javascript
// app.js
app.use(mongoSanitize()); // Prevent MongoDB injection

// Validate role changes
if (!["admin", "customer"].includes(role)) {
  throw ApiError.badRequest("Invalid role");
}
```

---

## Testing Authorization

### Test Cases

#### 1. Unauthenticated Access

```bash
# Should return 401
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview"
# Expected: "Access denied. No token provided."
```

#### 2. Invalid Token

```bash
# Should return 401
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview" \
  -H "Authorization: Bearer invalid_token"
# Expected: "Invalid token. Please log in again."
```

#### 3. Customer Accessing Admin Route

```bash
# Should return 403
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview" \
  -H "Authorization: Bearer CUSTOMER_TOKEN"
# Expected: "Role 'customer' is not authorized to access this resource."
```

#### 4. Admin Access (Success)

```bash
# Should return 200
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview" \
  -H "Authorization: Bearer ADMIN_TOKEN"
# Expected: Dashboard data
```

#### 5. Expired Token

```bash
# Should return 401
curl -X GET "http://localhost:5000/api/v1/admin/dashboard/overview" \
  -H "Authorization: Bearer EXPIRED_TOKEN"
# Expected: "Token has expired. Please refresh your token."
```

#### 6. Deactivated Account

```bash
# Should return 403
curl -X GET "http://localhost:5000/api/v1/orders" \
  -H "Authorization: Bearer DEACTIVATED_USER_TOKEN"
# Expected: "Your account has been deactivated."
```

---

### Automated Testing

```javascript
// tests/auth.test.js
describe("Authorization", () => {
  let customerToken, adminToken;

  beforeAll(async () => {
    // Create test users
    const customer = await User.create({
      name: "Customer",
      email: "customer@test.com",
      password: "password123",
      role: "customer",
    });

    const admin = await User.create({
      name: "Admin",
      email: "admin@test.com",
      password: "password123",
      role: "admin",
    });

    // Generate tokens
    customerToken = generateToken(customer);
    adminToken = generateToken(admin);
  });

  test("Customer cannot access admin dashboard", async () => {
    const response = await request(app)
      .get("/api/v1/admin/dashboard/overview")
      .set("Authorization", `Bearer ${customerToken}`);

    expect(response.status).toBe(403);
    expect(response.body.message).toContain("not authorized");
  });

  test("Admin can access admin dashboard", async () => {
    const response = await request(app)
      .get("/api/v1/admin/dashboard/overview")
      .set("Authorization", `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toBeDefined();
  });

  test("Unauthenticated request is rejected", async () => {
    const response = await request(app).get("/api/v1/admin/dashboard/overview");

    expect(response.status).toBe(401);
  });
});
```

---

## Best Practices

### 1. Always Use HTTPS in Production

```javascript
// Force HTTPS
if (process.env.NODE_ENV === "production") {
  app.use((req, res, next) => {
    if (req.header("x-forwarded-proto") !== "https") {
      res.redirect(`https://${req.header("host")}${req.url}`);
    } else {
      next();
    }
  });
}
```

### 2. Implement Refresh Tokens

```javascript
// Separate access token (short-lived) and refresh token (long-lived)
const accessToken = jwt.sign(payload, secret, { expiresIn: "15m" });
const refreshToken = jwt.sign(payload, refreshSecret, { expiresIn: "7d" });
```

### 3. Audit Logging

```javascript
// Log all admin actions
const adminAuditLog = async (req, res, next) => {
  if (req.user && req.user.role === "admin") {
    await AuditLog.create({
      user: req.user._id,
      action: req.method,
      resource: req.originalUrl,
      ip: req.ip,
      timestamp: new Date(),
    });
  }
  next();
};

router.use("/admin", auth, authorize("admin"), adminAuditLog);
```

### 4. Two-Factor Authentication (2FA)

```javascript
// Add 2FA requirement for admins
const require2FA = async (req, res, next) => {
  if (req.user.role === "admin" && !req.user.is2FAVerified) {
    return next(ApiError.forbidden("2FA verification required"));
  }
  next();
};
```

### 5. IP Whitelisting for Admin

```javascript
// Restrict admin access to specific IPs
const adminIPWhitelist = ["192.168.1.1", "10.0.0.1"];

const checkAdminIP = (req, res, next) => {
  if (req.user.role === "admin") {
    const clientIP = req.ip || req.connection.remoteAddress;
    if (!adminIPWhitelist.includes(clientIP)) {
      return next(ApiError.forbidden("Access from this IP is not allowed"));
    }
  }
  next();
};
```

---

## Common Patterns

### Pattern: Resource Ownership Check

```javascript
// User can only access their own resources
const checkOwnership = (req, res, next) => {
  if (
    req.user.role !== "admin" &&
    req.params.userId !== req.user._id.toString()
  ) {
    return next(ApiError.forbidden("You can only access your own resources"));
  }
  next();
};

router.get("/users/:userId/orders", auth, checkOwnership, getUserOrders);
```

### Pattern: Soft Delete (Admin Only)

```javascript
// Regular users cannot see deleted items
const Product = mongoose.model("Product");

productSchema.methods.softDelete = async function () {
  this.deletedAt = new Date();
  this.isActive = false;
  await this.save();
};

// Query middleware to filter deleted items
productSchema.pre(/^find/, function (next) {
  if (!this.options.showDeleted) {
    this.where({ deletedAt: null });
  }
  next();
});

// Admin can see deleted items
const getProducts = async (req, res) => {
  const options = req.user.role === "admin" ? { showDeleted: true } : {};
  const products = await Product.find().setOptions(options);
  res.json(products);
};
```

---

## Troubleshooting

### Issue: "Access denied. No token provided"

**Solution**: Ensure Authorization header is set: `Bearer YOUR_TOKEN`

### Issue: "Invalid token"

**Solution**: Check if JWT_SECRET matches between token generation and verification

### Issue: "Token has expired"

**Solution**: User needs to log in again or implement refresh token mechanism

### Issue: "Role not authorized"

**Solution**: User role doesn't match required role(s) for the endpoint

### Issue: "Your account has been deactivated"

**Solution**: Admin needs to reactivate the user account

---

## Summary

The role-based authorization system provides:

✅ **Secure Authentication** - JWT-based with token expiration  
✅ **Role-Based Access Control** - Admin and customer roles  
✅ **Password Change Detection** - Invalidates old tokens  
✅ **Account Status Verification** - Checks if user is active  
✅ **Flexible Middleware** - Easy to apply to any route  
✅ **Conditional Authorization** - Role checks inside controllers  
✅ **Security Best Practices** - Rate limiting, sanitization, HTTPS

The implementation is production-ready, scalable, and follows security best practices.
