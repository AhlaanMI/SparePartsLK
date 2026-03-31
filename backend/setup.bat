@echo off
echo ===================================
echo   Spare Parts LK - Quick Setup
echo ===================================
echo.

REM Check if .env exists
if not exist .env (
    echo Creating .env file from .env.example...
    copy .env.example .env
    echo [OK] .env file created
    echo.
    echo [!] IMPORTANT: Edit .env file and add:
    echo    - JWT_SECRET ^(generate a random string^)
    echo    - MONGODB_URI ^(your MongoDB connection string^)
    echo    - Cloudinary credentials ^(cloud_name, api_key, api_secret^)
    echo.
) else (
    echo [OK] .env file already exists
)

REM Check if node_modules exists
if not exist node_modules (
    echo.
    echo Installing dependencies...
    call npm install
    echo [OK] Dependencies installed
) else (
    echo [OK] Dependencies already installed
)

echo.
echo ===================================
echo   Setup Complete!
echo ===================================
echo.
echo Next steps:
echo.
echo 1. Configure your .env file with:
echo    - MongoDB URI
echo    - JWT secret
echo    - Cloudinary credentials
echo.
echo 2. Create database indexes:
echo    npm run create-indexes
echo.
echo 3. Create an admin user:
echo    npm run create-admin
echo.
echo 4. Start the server:
echo    npm start        ^(production^)
echo    npm run dev      ^(development with nodemon^)
echo.
pause
