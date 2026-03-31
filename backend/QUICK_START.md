# Quick Start Guide - Spare Parts LK

## ✅ Current Status

- Dependencies installed
- Setup scripts created
- All bugs fixed
- Project ready to run

## 📋 Setup Checklist

### Step 1: Configure Environment Variables

Open `.env` file and replace these values:

#### 1. MongoDB Atlas Connection (REQUIRED)

```
MONGO_URI=mongodb+srv://YOUR_USERNAME:YOUR_PASSWORD@YOUR_CLUSTER.mongodb.net/sparepartslk?retryWrites=true&w=majority
```

**How to get your MongoDB Atlas URI:**

1. Go to https://cloud.mongodb.com/
2. Sign in to your account
3. Click "Connect" on your cluster
4. Choose "Connect your application"
5. Copy the connection string
6. Replace `<password>` with your database password
7. Replace `<database>` with `sparepartslk`

#### 2. JWT Secret (REQUIRED)

```
JWT_SECRET=your_super_secret_jwt_key_here
```

**Generate a strong JWT secret:**

Option A - Using Node.js:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Option B - Use any random string (minimum 32 characters):

```
JWT_SECRET=my_super_long_secret_key_for_jwt_tokens_min_32_chars
```

#### 3. Cloudinary Credentials (REQUIRED for image uploads)

```
CLOUDINARY_CLOUD_NAME=your_cloud_name_here
CLOUDINARY_API_KEY=your_api_key_here
CLOUDINARY_API_SECRET=your_api_secret_here
```

**How to get Cloudinary credentials:**

1. Go to https://cloudinary.com/
2. Sign up for free account
3. Go to Dashboard: https://cloudinary.com/console
4. Copy your credentials:
   - Cloud Name
   - API Key
   - API Secret

---

### Step 2: Create Database Indexes (Performance)

Run this command to create all required database indexes:

```bash
npm run create-indexes
```

**Expected Output:**

```
=== Creating Database Indexes ===

✓ Connected to MongoDB

Creating User indexes...
✓ User indexes created

Creating Product indexes...
✓ Product indexes created

Creating Order indexes...
✓ Order indexes created

Creating Category indexes...
✓ Category indexes created

✓ All indexes created successfully!
```

---

### Step 3: Create Admin User

Run this command to create your first admin account:

```bash
npm run create-admin
```

**You'll be prompted to enter:**

- Admin Name
- Admin Email
- Password (minimum 8 characters)
- Phone (optional)

**Example:**

```
=== Create Admin User ===

✓ Connected to MongoDB
Admin Name: John Admin
Admin Email: admin@example.com
Password (min 8 characters): MyPass123
Phone (optional):

✓ Admin user created successfully!

Details:
  ID: 65f1a2b3c4d5e6f7g8h9i0j1
  Name: John Admin
  Email: admin@example.com
  Role: admin
```

---

### Step 4: Start the Server

#### Development Mode (with auto-reload):

```bash
npm run dev
```

#### Production Mode:

```bash
npm start
```

**Expected Output:**

```
Server running in development mode on port 5000
```

---

## 🧪 Test Your Setup

### 1. Health Check

Open your browser or use curl:

```bash
curl http://localhost:5000/health
```

**Expected Response:**

```json
{
  "status": "ok",
  "timestamp": "2026-03-15T01:47:02.550Z"
}
```

### 2. Login as Admin

```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"email\":\"admin@example.com\",\"password\":\"MyPass123\"}"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "user": {
      "name": "John Admin",
      "email": "admin@example.com",
      "role": "admin"
    },
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  }
}
```

### 3. Access Admin Dashboard

```bash
# Get the token from login response, then:
curl http://localhost:5000/api/v1/admin/dashboard/overview \
  -H "Authorization: Bearer YOUR_TOKEN_HERE"
```

---

## 🚨 Troubleshooting

### Error: "Missing required Cloudinary environment variables"

- **Solution:** Make sure you've added all 3 Cloudinary credentials to `.env`
- Double-check the variable names match exactly

### Error: "MongooseServerSelectionError"

- **Solution:** Check your MongoDB Atlas connection string
- Make sure:
  - Username and password are correct
  - Your IP address is whitelisted in Atlas
  - Network access is configured

### Error: "jwt must be provided"

- **Solution:** Make sure `JWT_SECRET` is set in `.env`
- Restart the server after changing `.env`

### Error: "Cannot find module"

- **Solution:** Run `npm install` to install dependencies

### Port 5000 already in use

- **Solution:** Change `PORT` in `.env` to another port (e.g., 3000, 8000)

---

## 📡 API Endpoints

Once running, your API will be available at:

**Base URL:** `http://localhost:5000/api/v1`

### Quick Reference:

- Health Check: `GET /health`
- Login: `POST /api/v1/auth/login`
- Register: `POST /api/v1/auth/register`
- Products: `GET /api/v1/products`
- Admin Dashboard: `GET /api/v1/admin/dashboard/overview` (Admin only)
- Upload Image: `POST /api/v1/uploads/image` (Admin only)

For full API documentation, see `README.md`

---

## 🎉 Success!

If you see "Server running in development mode on port 5000" and the health check returns `{"status":"ok"}`, you're all set!

Your e-commerce backend is now running successfully.

---

## Next Steps

1. Test the API endpoints with Postman or curl
2. Create some test products
3. Upload product images
4. Create test orders
5. Explore the admin dashboard analytics

Need help? Check the full documentation in `README.md` or `FIXES_APPLIED.md`
