const router = require("express").Router();
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require("../controllers/categoryController");
const { auth, authorize } = require("../middlewares/auth");
const { ROLES } = require("../utils/constants");

router.get("/", getCategories);

router.use(auth, authorize(ROLES.ADMIN));
router.post("/", createCategory);
router.put("/:id", updateCategory);
router.delete("/:id", deleteCategory);

module.exports = router;
