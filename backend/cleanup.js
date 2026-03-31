const fs = require("fs");
const path = require("path");

// Files to delete from backend root
const backendDelete = [
  "create-dirs.js",
  "create-page.js",
  "create-structure.js",
  "test-path.js",
  "testLogin.js",
  "IMAGE_UPLOAD_EXAMPLES.js",
  "run-script.bat",
  "run-script.vbs",
  "setup.bat",
  "setup.sh",
  "ADMIN_API.md",
  "ADMIN_DASHBOARD_SUMMARY.md",
  "ADMIN_QUICK_REFERENCE.md",
  "FIXES_APPLIED.md",
  "IMPLEMENTATION.md",
  "QUICK_START.md",
  "ROLE_BASED_AUTHORIZATION.md",
  "UPLOAD_API.md",
  "UPLOAD_SECURITY.md",
  "cleanup.js",
];

// Files to delete from frontend root
const frontendDelete = [
  "frontend/setup.js",
  "frontend/setup-product-page.js",
  "frontend/setup-product-page-debug.js",
  "frontend/create-dirs.js",
  "frontend/create_dir.bat",
  "frontend/app/product/page-temp.js",
];

// Create scripts directory and move files
fs.mkdirSync("scripts", { recursive: true });
["createAdmin.js", "createIndexes.js"].forEach((f) => {
  if (fs.existsSync(f)) {
    fs.copyFileSync(f, "scripts/" + f);
    fs.unlinkSync(f);
    console.log("Moved " + f + " -> scripts/" + f);
  }
});

// Delete backend files
backendDelete.forEach((f) => {
  if (fs.existsSync(f)) {
    fs.unlinkSync(f);
    console.log("Deleted " + f);
  }
});

// Delete frontend files
frontendDelete.forEach((f) => {
  if (fs.existsSync(f)) {
    fs.unlinkSync(f);
    console.log("Deleted " + f);
  }
});

console.log("Done!");
