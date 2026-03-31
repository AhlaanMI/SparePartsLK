const express = require("express");
const path = require("path");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");
const rateLimit = require("express-rate-limit");
const mongoSanitize = require("express-mongo-sanitize");
const cookieParser = require("cookie-parser");
const config = require("./config");
const routes = require("./routes");
const errorHandler = require("./middlewares/errorHandler");
const logger = require("./utils/logger");

const app = express();

// Security headers
app.use(helmet());

// CORS with credentials
app.use(
  cors({
    origin: config.cors?.origin || true,
    credentials: true,
  }),
);

// Rate limiting
app.use(
  rateLimit({
    windowMs: config.rateLimit.windowMs,
    max: config.rateLimit.max,
    message: {
      success: false,
      message: "Too many requests, please try again later",
    },
  }),
);

// Cookie parser
app.use(cookieParser());

// Body parsers
app.use(express.json({ limit: "10kb" }));
app.use(express.urlencoded({ extended: true }));

// Sanitize mongo queries - Disabled temporarily due to Express 5 compatibility issue
// TODO: Update express-mongo-sanitize or use alternative
// app.use(mongoSanitize());

// HTTP request logging
const morganStream = { write: (message) => logger.http(message.trim()) };
app.use(morgan("short", { stream: morganStream }));

// Health check
app.get("/health", (req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// API routes
app.use("/api/v1", routes);

// Serve locally uploaded files
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Global error handler
app.use(errorHandler);

module.exports = app;
