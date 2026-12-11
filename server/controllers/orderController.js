const Order = require("../models/Order");
const Product = require("../models/Product");
const asyncHandler = require("../middleware/asyncHandler");

// POST /api/orders  (logged-in user)
const createOrder = asyncHandler(async (req, res) => {
  const { items, deliveryAddress, note } = req.body;

  // Merge duplicate products: [{A,1},{A,2}] becomes A:3
  const wanted = new Map();
  items.forEach(({ product, quantity }) => {
    wanted.set(product, (wanted.get(product) || 0) + Number(quantity));
  });

  const reserved = []; // stock we have taken so far (so we can undo it)
  const orderItems = [];

  try {
    for (const [productId, qty] of wanted) {
      // One atomic step: reduce stock only if enough is left
      const product = await Product.findOneAndUpdate(
        { _id: productId, stock: { $gte: qty } },
        { $inc: { stock: -qty } },
        { new: true }
      );

      if (!product) {
        const exists = await Product.findById(productId);
        res.status(exists ? 400 : 404);
        throw new Error(exists ? `Not enough stock for ${exists.name}` : "Product not found");
      }

      reserved.push({ id: product._id, qty });
      orderItems.push({
        product: product._id,
        name: product.name,
        price: product.price,
        quantity: qty,
      });
    }

    const total = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      total: Math.round(total * 100) / 100,
      deliveryAddress,
      note,
    });

    res.status(201).json(order);
  } catch (error) {
    // Something failed: put back any stock we already took
    await Promise.all(
      reserved.map((r) => Product.findByIdAndUpdate(r.id, { $inc: { stock: r.qty } }))
    );
    throw error;
  }
});

// GET /api/orders/my  (logged-in user)
const getMyOrders = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
  res.json(orders);
});

// GET /api/orders?status=pending  (admin)
const getAllOrders = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status) filter.status = req.query.status;

  const orders = await Order.find(filter)
    .populate("user", "name email")
    .sort({ createdAt: -1 });
  res.json(orders);
});

// GET /api/orders/:id  (owner or admin)
const getOrderById = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id).populate("user", "name email");
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }

  const isOwner = order.user._id.toString() === req.user._id.toString();
  if (!isOwner && req.user.role !== "admin") {
    res.status(403);
    throw new Error("Not allowed to view this order");
  }
  res.json(order);
});

// PUT /api/orders/:id/status  (admin)
const updateOrderStatus = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  if (order.status === "cancelled") {
    res.status(400);
    throw new Error("Cancelled orders cannot be updated");
  }

  order.status = req.body.status;
  await order.save();
  res.json(order);
});

// PUT /api/orders/:id/cancel  (owner, only while pending)
const cancelOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) {
    res.status(404);
    throw new Error("Order not found");
  }
  if (order.user.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not allowed to cancel this order");
  }
  if (order.status !== "pending") {
    res.status(400);
    throw new Error("Only pending orders can be cancelled");
  }

  // Give the stock back
  await Promise.all(
    order.items.map((item) =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
    )
  );

  order.status = "cancelled";
  await order.save();
  res.json(order);
});

module.exports = {
  createOrder,
  getMyOrders,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  cancelOrder,
};