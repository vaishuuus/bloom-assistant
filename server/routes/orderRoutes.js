const express = require("express");
const {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
} = require("../controllers/orderController");
const { protect, adminOnly } = require("../middleware/authMiddleware");
const { validate, orderRules, orderStatusRules } = require("../middleware/validators");

const router = express.Router();

router.post("/", protect, orderRules, validate, createOrder);
router.get("/", protect, adminOnly, getAllOrders);
router.get("/my", protect, getMyOrders);          // must come BEFORE "/:id"
router.get("/:id", protect, getOrderById);
router.put("/:id/status", protect, adminOnly, orderStatusRules, validate, updateOrderStatus);
router.put("/:id/cancel", protect, cancelOrder);

module.exports = router;