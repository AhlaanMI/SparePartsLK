#!/bin/bash

echo "==================================="
echo "  Spare Parts LK - Quick Setup"
echo "==================================="
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "Creating .env file from .env.example..."
    cp .env.example .env
    echo "✓ .env file created"
    echo ""
    echo "⚠️  IMPORTANT: Edit .env file and add:"
    echo "   - JWT_SECRET (generate a random string)"
    echo "   - MONGODB_URI (your MongoDB connection string)"
    echo "   - Cloudinary credentials (cloud_name, api_key, api_secret)"
    echo ""
else
    echo "✓ .env file already exists"
fi

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo ""
    echo "Installing dependencies..."
    npm install
    echo "✓ Dependencies installed"
else
    echo "✓ Dependencies already installed"
fi

echo ""
echo "==================================="
echo "  Setup Complete!"
echo "==================================="
echo ""
echo "Next steps:"
echo ""
echo "1. Configure your .env file with:"
echo "   - MongoDB URI"
echo "   - JWT secret"
echo "   - Cloudinary credentials"
echo ""
echo "2. Create database indexes:"
echo "   npm run create-indexes"
echo ""
echo "3. Create an admin user:"
echo "   npm run create-admin"
echo ""
echo "4. Start the server:"
echo "   npm start        (production)"
echo "   npm run dev      (development with nodemon)"
echo ""
