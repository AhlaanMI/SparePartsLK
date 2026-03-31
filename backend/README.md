# SparePartsLK - Vehicle Spare Parts E-Commerce Backend

Production-ready REST API backend for an e-commerce platform that sells vehicle spare parts in Sri Lanka. Built with Node.js, Express, and MongoDB following the MVC architecture pattern.

## Tech Stack

- **Runtime:** Node.js
- **Framework:** Express 5
- **Database:** MongoDB with Mongoose 9 ODM
- **Authentication:** JWT (JSON Web Tokens)
- **Image Storage:** Cloudinary
- **File Upload:** Multer with Sharp validation
- **Validation:** Joi
- **Logging:** Winston + Morgan
- **Security:** Helmet, CORS, Rate Limiting, Mongo Sanitize

## Features

✅ **Authentication & Authorization**

- JWT-based authentication
- Role-based access control (Admin/Customer)
- Password hashing with bcrypt
- Token expiry and refresh handling

✅ **Product Management**

- Full CRUD operations
- Image upload with Cloudinary integration
- Advanced search and filtering
- Category management
- Stock tracking

✅ **Admin Dashboard**

- Comprehensive analytics (revenue, users, inventory)
- Bulk operations (products, orders)
- User management
- Order management

✅ **Image Upload System**

- Single and multiple image uploads
- File validation (type, size, dimensions)
- Cloud storage with Cloudinary
- Image optimization and transformations
- Automatic format conversion to WebP

✅ **Security**

- Helmet for HTTP headers
- Rate limiting
- NoSQL injection prevention
- XSS protection
- Input validation with Joi

✅ **Performance**

- Database indexing
- Query optimization
- Pagination on all list endpoints
- Efficient aggregation pipelines

## Getting Started

### Prerequisites

- Node.js (v18 or higher)
- MongoDB (local or Atlas)

### Quick Setup (Recommended)

Run the setup script:

**Windows:**

```bash
setup.bat
```

**Linux/Mac:**

```bash
chmod +x setup.sh
./setup.sh
```

This will:

1. Copy `.env.example` to `.env`
2. Install npm dependencies

### Manual Setup

```bash
# Install dependencies
npm install

# Create environment file
cp .env.example .env
```

### Environment Variables

Edit `.env` with your values:

```
NODE_ENV=development
PORT=5000
MONGO_URI=mongodb://localhost:27017/sparepartslk
JWT_SECRET=your_secret_key_here_use_long_random_string
JWT_EXPIRES_IN=7d
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
LOG_LEVEL=debug

# Cloudinary Configuration (for image uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### Initial Setup

After configuring `.env`:

```bash
# 1. Create database indexes (IMPORTANT for performance)
npm run create-indexes

# 2. Create an admin user
npm run create-admin

# 3. Seed all collections with sample data (resets seeded collections by default)
npm run seed:all
```

### Seeded Data (`npm run seed:all`)

The seed command populates all main collections used by the backend:

- `users` (admin + customer accounts)
- `categories`
- `vehiclecompatibilities`
- `products`
- `spareparts`
- `orders`
- `carts`
- `reviews`
- `refreshtokens`

By default, `npm run seed:all` clears these collections first, then inserts fresh sample records.
Use `node seedAll.js --no-reset` if you want to append data without deleting existing documents.

Default seeded login credentials:

- Admin: `admin@sparepartslk.com` / `Admin@123`
- Customer: `nimal@example.com` / `Customer@123`
- Customer: `sanjaya@example.com` / `Customer@123`

### Run

```bash
# Development (auto-reload with nodemon)
npm run dev

# Production
npm start
```

The server starts on `http://localhost:5000`. Hit `/health` to verify it's running.

---

## Project Structure

```
parts/
├── config/              # Configuration & database connection
│   ├── index.js         # Central config (reads .env)
│   └── db.js            # MongoDB connection
├── controllers/         # Route handlers (thin layer)
│   ├── authController.js
│   ├── productController.js
│   ├── orderController.js
│   └── categoryController.js
├── middlewares/          # Express middleware pipeline
│   ├── auth.js          # JWT verification & role guard
│   ├── errorHandler.js  # Global error handler
│   └── validate.js      # Joi validation middleware
├── models/              # Mongoose schemas
│   ├── User.js
│   ├── Product.js
│   ├── Order.js
│   └── Category.js
├── routes/              # Route definitions
│   ├── index.js         # Central router
│   ├── authRoutes.js
│   ├── productRoutes.js
│   ├── orderRoutes.js
│   ├── categoryRoutes.js
│   └── validations.js   # Joi schemas
├── services/            # Business logic layer
│   ├── authService.js
│   ├── productService.js
│   └── orderService.js
├── utils/               # Shared helpers
│   ├── ApiError.js      # Custom error class
│   ├── logger.js        # Winston logger
│   ├── response.js      # JSON response helpers
│   └── constants.js     # Enums & constants
├── logs/                # Log files (auto-generated)
├── app.js               # Express app setup
├── server.js            # Entry point
└── .env.example         # Environment template
```

---

## Folder Explanations

### `config/`

Centralizes all application configuration. `index.js` reads environment variables from `.env` and exports a single config object — no other file reads `process.env` directly. `db.js` handles the MongoDB connection lifecycle. This separation means you can swap databases or add Redis config without touching business logic.

### `controllers/`

The **C** in MVC. Controllers receive HTTP requests from routes, call the appropriate service, and return a formatted response. They are intentionally kept thin — no database queries or business rules live here. This makes them easy to test and swap out if you change your HTTP framework.

### `models/`

The **M** in MVC. Mongoose schemas define the shape of your data and provide built-in validation, hooks (e.g., password hashing before save), and indexes. Each model maps to a MongoDB collection. This is the single source of truth for your data structure.

### `routes/`

Maps URL paths to controller functions and applies middleware (authentication, validation) at the route level. Routes define _what_ endpoints exist and _who_ can access them, but contain no logic themselves. The central `index.js` mounts all sub-routers under `/api/v1`.

### `middlewares/`

Cross-cutting concerns that run in the Express request pipeline:

- **`auth.js`** — Verifies JWT tokens and enforces role-based access control.
- **`errorHandler.js`** — Catches all errors (including Mongoose-specific ones) and returns consistent JSON error responses. Shows stack traces only in development.
- **`validate.js`** — Factory that creates Joi validation middleware for any schema.

### `services/`

The core business logic layer. Services contain all the rules — stock validation, total calculation, duplicate checking, token generation. Controllers call services; services call models. This separation means your logic is reusable (e.g., a future CLI tool or queue worker can call the same service) and independently testable.

### `utils/`

Shared utilities used across all layers:

- **`ApiError.js`** — Custom error class with static factories (`ApiError.notFound()`, `ApiError.badRequest()`, etc.) and an `isOperational` flag to distinguish expected errors from bugs.
- **`logger.js`** — Winston logger with file transports (`logs/error.log`, `logs/combined.log`) and console output in development.
- **`response.js`** — Consistent JSON response helpers including pagination metadata.
- **`constants.js`** — Enums for roles, order statuses, and vehicle types used across the app.

---

## API Endpoints

### Health Check

| Method | Endpoint  | Auth   | Description   |
| ------ | --------- | ------ | ------------- |
| GET    | `/health` | Public | Server health |

### Authentication — `/api/v1/auth`

| Method | Endpoint    | Auth   | Description         |
| ------ | ----------- | ------ | ------------------- |
| POST   | `/register` | Public | Register new user   |
| POST   | `/login`    | Public | Login & get token   |
| GET    | `/me`       | JWT    | Get current profile |

### Products — `/api/v1/products`

| Method | Endpoint | Auth   | Description          |
| ------ | -------- | ------ | -------------------- |
| GET    | `/`      | Public | List/search products |
| GET    | `/:id`   | Public | Get product details  |
| POST   | `/`      | Admin  | Create product       |
| PUT    | `/:id`   | Admin  | Update product       |
| DELETE | `/:id`   | Admin  | Delete product       |

**Query parameters for `GET /products`:**

| Param         | Type   | Description                          |
| ------------- | ------ | ------------------------------------ |
| `page`        | Number | Page number (default: 1)             |
| `limit`       | Number | Items per page (default: 20)         |
| `search`      | String | Full-text search (name, description) |
| `category`    | String | Filter by category ID                |
| `brand`       | String | Filter by brand name                 |
| `minPrice`    | Number | Minimum price                        |
| `maxPrice`    | Number | Maximum price                        |
| `vehicleMake` | String | Filter by compatible vehicle make    |
| `sort`        | String | Sort field (default: `-createdAt`)   |

### Orders — `/api/v1/orders`

| Method | Endpoint      | Auth  | Description         |
| ------ | ------------- | ----- | ------------------- |
| POST   | `/`           | JWT   | Place a new order   |
| GET    | `/`           | JWT   | Get my orders       |
| GET    | `/:id`        | JWT   | Get order details   |
| PUT    | `/:id/status` | Admin | Update order status |

### Categories — `/api/v1/categories`

| Method | Endpoint | Auth   | Description         |
| ------ | -------- | ------ | ------------------- |
| GET    | `/`      | Public | List all categories |
| POST   | `/`      | Admin  | Create category     |
| PUT    | `/:id`   | Admin  | Update category     |
| DELETE | `/:id`   | Admin  | Delete category     |

### Image Uploads — `/api/v1/uploads`

| Method | Endpoint           | Auth   | Description             |
| ------ | ------------------ | ------ | ----------------------- |
| POST   | `/image`           | Admin  | Upload single image     |
| POST   | `/images`          | Admin  | Upload multiple images  |
| POST   | `/products`        | Admin  | Upload product images   |
| DELETE | `/image/:publicId` | Admin  | Delete single image     |
| POST   | `/delete-many`     | Admin  | Delete multiple images  |
| GET    | `/optimize`        | Public | Get optimized image URL |

### Admin Dashboard — `/api/v1/admin`

| Method | Endpoint               | Auth  | Description                   |
| ------ | ---------------------- | ----- | ----------------------------- |
| GET    | `/dashboard/overview`  | Admin | Dashboard statistics          |
| GET    | `/dashboard/revenue`   | Admin | Revenue analytics             |
| GET    | `/dashboard/users`     | Admin | User analytics                |
| GET    | `/dashboard/inventory` | Admin | Inventory analytics           |
| GET    | `/products`            | Admin | Get all products (admin view) |
| PUT    | `/products/bulk`       | Admin | Bulk update products          |
| DELETE | `/products/bulk`       | Admin | Bulk delete products          |
| GET    | `/orders/:id`          | Admin | Get order details             |
| PUT    | `/orders/bulk-status`  | Admin | Bulk update order status      |
| GET    | `/categories/detailed` | Admin | Categories with product count |
| GET    | `/users`               | Admin | Get all users                 |
| PUT    | `/users/:id/status`    | Admin | Update user status            |
| PUT    | `/users/:id/role`      | Admin | Update user role              |

---

## Data Models

### User

| Field    | Type   | Notes                                     |
| -------- | ------ | ----------------------------------------- |
| name     | String | Required, max 100 chars                   |
| email    | String | Required, unique, lowercase               |
| password | String | Required, min 6, hashed with bcrypt (x12) |
| phone    | String | Optional                                  |
| role     | String | `admin` or `customer` (default: customer) |
| address  | Object | `{ street, city, district, postalCode }`  |

### Product

| Field              | Type     | Notes                                       |
| ------------------ | -------- | ------------------------------------------- |
| name               | String   | Required, max 200 chars                     |
| description        | String   | Optional, max 2000 chars                    |
| partNumber         | String   | Unique, sparse index                        |
| price              | Number   | Required, min 0                             |
| stock              | Number   | Required, min 0, default 0                  |
| category           | ObjectId | Reference to Category                       |
| brand              | String   | Optional                                    |
| compatibleVehicles | Array    | `[{ make, model, yearFrom, yearTo, type }]` |
| images             | [String] | Array of image URLs                         |
| isActive           | Boolean  | Default true                                |

**Vehicle types:** Car, Van, SUV, Truck, Bus, Motorcycle, Three-Wheeler

### Order

| Field           | Type     | Notes                                       |
| --------------- | -------- | ------------------------------------------- |
| user            | ObjectId | Reference to User                           |
| items           | Array    | `[{ product, name, quantity, price }]`      |
| shippingAddress | Object   | `{ street, city, district, postalCode }`    |
| totalAmount     | Number   | Auto-calculated from items                  |
| status          | String   | `pending → confirmed → shipped → delivered` |
| notes           | String   | Optional                                    |

**Order statuses:** `pending`, `confirmed`, `shipped`, `delivered`, `cancelled`

### Category

| Field       | Type     | Notes                            |
| ----------- | -------- | -------------------------------- |
| name        | String   | Required, unique, max 100 chars  |
| description | String   | Optional, max 500 chars          |
| parent      | ObjectId | Self-reference for subcategories |

---

## Request & Response Examples

### Register

```bash
POST /api/v1/auth/register
Content-Type: application/json

{
  "name": "Kamal Perera",
  "email": "kamal@example.com",
  "password": "secure123",
  "phone": "0771234567",
  "address": {
    "street": "123 Galle Road",
    "city": "Colombo",
    "district": "Colombo",
    "postalCode": "00300"
  }
}
```

### Success Response

```json
{
  "success": true,
  "data": {
    "user": {
      "name": "Kamal Perera",
      "email": "kamal@example.com",
      "role": "customer"
    },
    "token": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

### Paginated Response

```json
{
  "success": true,
  "data": [ ... ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 150,
    "pages": 8
  }
}
```

### Error Response

```json
{
  "success": false,
  "message": "Invalid email or password"
}
```

---

## Security

| Feature            | Implementation                                         |
| ------------------ | ------------------------------------------------------ |
| HTTP headers       | Helmet (CSP, HSTS, X-Frame-Options, etc.)              |
| CORS               | Enabled via `cors` middleware                          |
| Rate limiting      | 100 requests per 15 minutes (configurable)             |
| NoSQL injection    | `express-mongo-sanitize` strips `$` and `.` from input |
| Body size limit    | 10kb max JSON payload                                  |
| Password hashing   | bcryptjs with 12 salt rounds                           |
| Authentication     | Stateless JWT with configurable expiry                 |
| Authorization      | Role-based access control (admin / customer)           |
| Input validation   | Joi schemas on route level                             |
| Error sanitization | Stack traces hidden in production                      |

---

## Logging

- **Winston** writes to `logs/error.log` (errors only) and `logs/combined.log` (all levels)
- **Morgan** pipes HTTP request logs to Winston at the `http` level
- Console output is enabled in development with colorized formatting
- Log level is configurable via `LOG_LEVEL` env variable
