const mongoose = require("mongoose");
const { OCCASIONS } = require("../config/constants");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Product name is required"],
      trim: true,
    },
    description: { type: String, trim: true, default: "" },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0.01, "Price must be greater than 0"],
    },
    occasion: [{ type: String, enum: OCCASIONS }],
    colors: [{ type: String, lowercase: true, trim: true }],
    stock: {
      type: Number,
      default: 0,
      min: [0, "Stock cannot be negative"],
    },
    imageUrl: { type: String, trim: true, default: "" },
  },
  { timestamps: true }
);

// Speeds up filtering and searching
productSchema.index({ occasion: 1, price: 1 });
productSchema.index({ name: "text" });

module.exports = mongoose.model("Product", productSchema);