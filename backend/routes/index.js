const router = require("express").Router();

router.use("/auth", require("./authRoutes"));
router.use("/products", require("./productRoutes"));
router.use("/spare-parts", require("./sparePartRoutes"));
router.use("/cart", require("./cartRoutes"));
router.use("/orders", require("./orderRoutes"));
router.use("/categories", require("./categoryRoutes"));
router.use("/uploads", require("./uploadRoutes"));
router.use("/admin", require("./adminRoutes"));

module.exports = router;
