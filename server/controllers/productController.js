const Product = require("../models/Product");
const asyncHandler = require("../middleware/asyncHandler");
const getProducts = asyncHandler(async (req, res) => {
  const { occasion, color, minPrice, maxPrice, search, page: rawPage, limit: rawLimit } = req.query;

  // Every parameter must be a single value (blocks ?search=a&search=b and similar)
  const values = [occasion, color, minPrice, maxPrice, search, rawPage, rawLimit];
  if (values.some((v) => v !== undefined && typeof v !== "string")) {
    res.status(400);
    throw new Error("Query parameters must be single values");
  }
  if ([minPrice, maxPrice].some((v) => v && Number.isNaN(Number(v)))) {
    res.status(400);
    throw new Error("Price filters must be numbers");
  }

  const page = Math.max(parseInt(rawPage) || 1, 1);
  const limit = Math.min(Math.max(parseInt(rawLimit) || 12, 1), 50);

  const filter = {};
  //

  if (occasion) filter.occasion = occasion;
  if (color) filter.colors = color.toLowerCase();

  if (minPrice || maxPrice) {
    filter.price = {};
    if (minPrice) filter.price.$gte = Number(minPrice);
    if (maxPrice) filter.price.$lte = Number(maxPrice);
  }

  if (search) {
    // escape special characters so users can't break the regex
    const safe = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    filter.name = { $regex: safe, $options: "i" };
  }

  const total = await Product.countDocuments(filter);
  const products = await Product.find(filter)
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    products,
    page,
    pages: Math.ceil(total / limit),
    total,
  });
});

// GET /api/products/:id
const getProductById = asyncHandler(async (req, res) => {
  const product = await Product.findById(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json(product);
});

// POST /api/products  (admin)
const createProduct = asyncHandler(async (req, res) => {
  const { name, description, price, occasion, colors, stock, imageUrl } = req.body;
  const product = await Product.create({
    name, description, price, occasion, colors, stock, imageUrl,
  });
  res.status(201).json(product);
});

// PUT /api/products/:id  (admin)
const updateProduct = asyncHandler(async (req, res) => {
  const allowed = ["name", "description", "price", "occasion", "colors", "stock", "imageUrl"];
  const updates = {};
  allowed.forEach((field) => {
    if (req.body[field] !== undefined) updates[field] = req.body[field];
  });

  const product = await Product.findByIdAndUpdate(req.params.id, updates, {
    returnDocument: "after",
    runValidators: true,
  });
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json(product);
});

// DELETE /api/products/:id  (admin)
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) {
    res.status(404);
    throw new Error("Product not found");
  }
  res.json({ message: "Product deleted" });
});

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};