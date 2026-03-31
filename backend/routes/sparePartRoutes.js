const express = require("express");
const router = express.Router();
const sparePartController = require("../controllers/sparePartController");
const { auth, authorize } = require("../middlewares/auth");
const validate = require("../middlewares/validate");
const {
  createSparePartSchema,
  updateSparePartSchema,
  updateStockSchema,
  querySchema,
  compatibilitySearchSchema,
  compatibilityQuerySchema,
} = require("./sparePartValidation");

/**
 * Spare Part Routes
 *
 * Public routes: GET (list, single, by vehicle, compatibility search)
 * Admin routes: POST, PUT, DELETE, PATCH stock
 */

// =============================================
// PUBLIC ROUTES
// =============================================

// List all spare parts with filtering
router.get("/", validate(querySchema, "query"), sparePartController.getAllSpareParts);

// Vehicle compatibility search (POST for complex input)
router.post(
  "/compatibility",
  validate(compatibilitySearchSchema, "body"),
  validate(compatibilityQuerySchema, "query"),
  sparePartController.findCompatibleParts
);

// Find by vehicle (simple URL-based)
router.get("/vehicle/:brand/:model/:year", sparePartController.findByVehicle);

// Get single spare part (must be after other specific routes)
router.get("/:id", sparePartController.getSparePartById);

// =============================================
// ADMIN ROUTES
// =============================================

router.post(
  "/",
  auth,
  authorize("admin"),
  validate(createSparePartSchema),
  sparePartController.createSparePart
);

router.put(
  "/:id",
  auth,
  authorize("admin"),
  validate(updateSparePartSchema),
  sparePartController.updateSparePart
);

router.delete("/:id", auth, authorize("admin"), sparePartController.deleteSparePart);

router.patch(
  "/:id/stock",
  auth,
  authorize("admin"),
  validate(updateStockSchema),
  sparePartController.updateStock
);

module.exports = router;
