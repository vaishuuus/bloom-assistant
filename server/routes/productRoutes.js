const express = require("express");
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { validate, productRules, productUpdateRules } = require("../middleware/validators");

const router = express.Router();

router.get("/", getProducts);
router.get("/:id", getProductById);

router.post("/", protect, adminOnly, productRules, validate, createProduct);
router.put("/:id", protect, adminOnly, productUpdateRules, validate, updateProduct);
router.delete("/:id", protect, adminOnly, deleteProduct);

module.exports = router;