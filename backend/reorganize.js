/**
 * Reorganizes the parts/ project into a proper monorepo:
 *   parts/
 *   ├── backend/
 *   ├── frontend/
 *   ├── package.json  (root - run both servers)
 *   └── .gitignore
 *
 * Run from: C:\Users\HP\Desktop\parts
 * Command:  node reorganize.js
 */

const fs = require("fs");
const path = require("path");

// ─── Helpers ────────────────────────────────────────────────────────────────

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    entry.isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d);
  }
}

function moveDir(src, dest) {
  if (!fs.existsSync(src)) return;
  copyDir(src, dest);
  fs.rmSync(src, { recursive: true, force: true });
  console.log(`  ✅ Moved  ${src}/ → ${dest}/`);
}

function moveFile(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  fs.unlinkSync(src);
  console.log(`  ✅ Moved  ${src} → ${dest}`);
}

function deleteFile(f) {
  if (fs.existsSync(f)) {
    fs.unlinkSync(f);
    console.log(`  🗑️  Deleted ${f}`);
  }
}

function deleteDir(d) {
  if (fs.existsSync(d)) {
    fs.rmSync(d, { recursive: true, force: true });
    console.log(`  🗑️  Deleted ${d}/`);
  }
}

// ─── Step 1: Create backend/ ─────────────────────────────────────────────────

console.log("\n📁 Step 1: Creating backend/ directory...");
fs.mkdirSync("backend", { recursive: true });
fs.mkdirSync("backend/scripts", { recursive: true });
fs.mkdirSync("backend/logs", { recursive: true });

// ─── Step 2: Move backend source directories ─────────────────────────────────

console.log("\n📦 Step 2: Moving backend source folders...");
[
  "config",
  "controllers",
  "middlewares",
  "models",
  "routes",
  "services",
  "utils",
].forEach((dir) => moveDir(dir, `backend/${dir}`));

// Move logs if has content
if (fs.existsSync("logs")) moveDir("logs", "backend/logs");

// Move scripts/ if cleanup was already run
if (fs.existsSync("scripts")) moveDir("scripts", "backend/scripts");

// ─── Step 3: Move utility scripts to backend/scripts/ ────────────────────────

console.log("\n📜 Step 3: Moving scripts...");
["createAdmin.js", "createIndexes.js"].forEach((f) => {
  if (fs.existsSync(f)) moveFile(f, `backend/scripts/${f}`);
});

// ─── Step 4: Move backend root files ─────────────────────────────────────────

console.log("\n📄 Step 4: Moving backend config files...");
["app.js", "server.js", ".env", ".env.example"].forEach((f) => {
  if (fs.existsSync(f)) moveFile(f, `backend/${f}`);
});

// Move backend package.json (rename to keep it separate from root)
if (fs.existsSync("package.json"))
  moveFile("package.json", "backend/package.json");
if (fs.existsSync("package-lock.json"))
  moveFile("package-lock.json", "backend/package-lock.json");

// ─── Step 5: Update backend package.json scripts ─────────────────────────────

console.log("\n🔧 Step 5: Updating backend/package.json scripts...");
if (fs.existsSync("backend/package.json")) {
  const pkg = JSON.parse(fs.readFileSync("backend/package.json", "utf-8"));
  pkg.scripts = {
    ...pkg.scripts,
    "create-admin": "node scripts/createAdmin.js",
    "create-indexes": "node scripts/createIndexes.js",
  };
  fs.writeFileSync("backend/package.json", JSON.stringify(pkg, null, 2));
  console.log("  ✅ Updated backend/package.json");
}

// ─── Step 6: Delete all temp/junk files ──────────────────────────────────────

console.log("\n🗑️  Step 6: Cleaning up junk files...");

// Backend root junk
[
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
  "run-cleanup.bat",
].forEach(deleteFile);

// Frontend junk
[
  "frontend/setup.js",
  "frontend/setup-product-page.js",
  "frontend/setup-product-page-debug.js",
  "frontend/create-dirs.js",
  "frontend/create_dir.bat",
  "frontend/app/product/page-temp.js",
  "frontend/README.md",
].forEach(deleteFile);

// ─── Step 7: Move node_modules ───────────────────────────────────────────────
// Note: node_modules is NOT moved (too large). User must run npm install in backend/

// ─── Step 8: Create root package.json (monorepo) ─────────────────────────────

console.log("\n📝 Step 7: Creating root monorepo files...");

const rootPackage = {
  name: "sparepartslk",
  version: "1.0.0",
  description: "Vehicle Spare Parts E-commerce - Sri Lanka",
  private: true,
  scripts: {
    dev: 'concurrently -n backend,frontend -c red,blue "npm run dev:backend" "npm run dev:frontend"',
    "dev:backend": "cd backend && npm run dev",
    "dev:frontend": "cd frontend && npm run dev",
    "start:backend": "cd backend && npm start",
    "start:frontend": "cd frontend && npm start",
    "install:all": "cd backend && npm install && cd ../frontend && npm install",
  },
  devDependencies: {
    concurrently: "^9.1.2",
  },
};

fs.writeFileSync("package.json", JSON.stringify(rootPackage, null, 2));
console.log("  ✅ Created root package.json");

// ─── Step 9: Create root .gitignore ──────────────────────────────────────────

const gitignore = `# Dependencies
node_modules/
backend/node_modules/
frontend/node_modules/

# Environment variables
backend/.env
frontend/.env.local

# Next.js build
frontend/.next/
frontend/out/

# Logs
backend/logs/*.log*.log

# OS files
.DS_Store
Thumbs.db

# IDE
.vscode/
.idea/
`;

fs.writeFileSync(".gitignore", gitignore);
console.log("  ✅ Created root .gitignore");

// ─── Step 10: Create root README.md ──────────────────────────────────────────

const readme = `# SparePartsLK - Vehicle Spare Parts E-commerce

Full-stack e-commerce platform for vehicle spare parts in Sri Lanka.

## Project Structure

\`\`\`
parts/
├── backend/          Node.js + Express + MongoDB API
│   ├── config/       Database, Cloudinary, Multer config
│   ├── controllers/  Route handlers
│   ├── middlewares/  Auth, validation, error handling
│   ├── models/       Mongoose schemas
│   ├── routes/       API route definitions
│   ├── services/     Business logic
│   ├── utils/        Helpers, logger, error classes
│   ├── scripts/      createAdmin.js, createIndexes.js
│   ├── logs/         Application logs
│   ├── app.js        Express app setup
│   └── server.js     Entry point
│
├── frontend/         Next.js 15 + Tailwind CSS + Redux
│   ├── app/          Pages (App Router)
│   ├── components/   Reusable UI components
│   ├── features/     Redux slices (auth, cart, products, orders)
│   ├── services/     Axios API calls
│   ├── store/        Redux store
│   ├── hooks/        Custom React hooks
│   └── utils/        Frontend utilities
│
└── package.json      Root monorepo (run both servers)
\`\`\`

## Getting Started

### 1. Install dependencies
\`\`\`bash
cd backend && npm install
cd ../frontend && npm install
\`\`\`

### 2. Set up environment
- Copy \`backend/.env.example\` to \`backend/.env\` and fill in values

### 3. Run development servers
\`\`\`bash
# From root - runs both backend and frontend
npm run dev

# Or run separately:
npm run dev:backend   # http://localhost:5000
npm run dev:frontend  # http://localhost:3000
\`\`\`

### 4. Create admin user
\`\`\`bash
cd backend && npm run create-admin
\`\`\`

## Tech Stack
- **Backend:** Node.js, Express 5, MongoDB, Mongoose, JWT, Cloudinary, Multer
- **Frontend:** Next.js 15, React, Tailwind CSS, Redux Toolkit, Axios
`;

fs.writeFileSync("README.md", readme);
console.log("  ✅ Created root README.md");

// ─── Done ─────────────────────────────────────────────────────────────────────

console.log(`
╔════════════════════════════════════════════════════╗
║  ✅  Reorganization complete!                      ║
╠════════════════════════════════════════════════════╣
║                                                    ║
║  NEXT STEPS:                                       ║
║                                                    ║
║  1. cd backend && npm install                      ║
║     (node_modules was not moved - reinstall)       ║
║                                                    ║
║  2. Verify backend/.env has your credentials       ║
║                                                    ║
║  3. From root: npm run dev                         ║
║     (starts both backend + frontend)               ║
║                                                    ║
╚════════════════════════════════════════════════════╝
`);
