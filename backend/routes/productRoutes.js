const router = require("express").Router();
const {
  getProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { auth, authorize } = require("../middlewares/auth");
const { ROLES } = require("../utils/constants");

router.get("/", getProducts);
router.get("/:id", getProduct);

router.use(auth, authorize(ROLES.ADMIN));
router.post("/", createProduct);
router.put("/:id", updateProduct);
router.delete("/:id", deleteProduct);

module.exports = router;
