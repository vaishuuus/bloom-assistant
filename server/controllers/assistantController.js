const Product = require("../models/Product");
const asyncHandler = require("../middleware/asyncHandler");
const { recommend } = require("../services/recommender");

// POST /api/assistant/recommend  (public)
const getRecommendations = asyncHandler(async (req, res) => {
  const { occasion, color } = req.body;
  const budget = req.body.budget ? Number(req.body.budget) : undefined;

  // .lean() returns plain objects, which is all the recommender needs
  const products = await Product.find({ stock: { $gt: 0 } }).lean();

  res.json(recommend(products, { occasion, color, budget }));
});

module.exports = { getRecommendations };