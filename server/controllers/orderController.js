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
        { returnDocument: "after" }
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

// Required current status for each new status. Order flow: pending, confirmed, delivered
const STATUS_FLOW = { confirmed: "pending", delivered: "confirmed" };

// PUT /api/orders/:id/status  (admin)
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status } = req.body;

  // One atomic step: change the status only if the order is in the right state
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, status: STATUS_FLOW[status] },
    { status },
    { returnDocument: "after" }
  );

  if (!order) {
    const existing = await Order.findById(req.params.id);
    res.status(existing ? 400 : 404);
    throw new Error(
      existing ? `Cannot change a ${existing.status} order to ${status}` : "Order not found"
    );
  }
  res.json(order);
});

// PUT /api/orders/:id/cancel  (owner, only while pending)
const cancelOrder = asyncHandler(async (req, res) => {
  // One atomic step: only the owner of a still-pending order can flip it to cancelled
  const order = await Order.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id, status: "pending" },
    { status: "cancelled" },
    { returnDocument: "after" }
  );

  if (!order) {
    const existing = await Order.findById(req.params.id);
    if (!existing) {
      res.status(404);
      throw new Error("Order not found");
    }
    if (existing.user.toString() !== req.user._id.toString()) {
      res.status(403);
      throw new Error("Not allowed to cancel this order");
    }
    res.status(400);
    throw new Error("Only pending orders can be cancelled");
  }

  // Only the request that won the status change gives the stock back
  await Promise.all(
    order.items.map((item) =>
      Product.findByIdAndUpdate(item.product, { $inc: { stock: item.quantity } })
    )
  );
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