const path = require("path");

console.log("__dirname:", __dirname);

const baseDir = path.join(__dirname, "frontend", "app", "product");
console.log("baseDir would be:", baseDir);

const correctPath = path.join(__dirname, "app", "product");
console.log("correct path should be:", correctPath);
