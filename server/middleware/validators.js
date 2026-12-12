const { OCCASIONS } = require("../config/constants");
const { body, validationResult } = require("express-validator");

const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res
      .status(400)
      .json({ message: errors.array().map((e) => e.msg).join(", ") });
  }
  next();
};

const registerRules = [
  body("name").trim().isLength({ min: 2 }).withMessage("Name must be at least 2 characters"),
  body("email").isEmail().withMessage("A valid email is required"),
  body("password").isLength({ min: 6 }).withMessage("Password must be at least 6 characters"),
];

const loginRules = [
  body("email").isEmail().withMessage("A valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

const productRules = [
  body("name").trim().notEmpty().withMessage("Product name is required"),
  body("price").isFloat({ min: 0.01 }).withMessage("Price must be greater than 0"),
  body("stock").optional().isInt({ min: 0 }).withMessage("Stock must be 0 or more"),
  body("occasion").optional().isArray().withMessage("Occasion must be a list"),
  body("occasion.*").isIn(OCCASIONS).withMessage(`Occasion must be one of: ${OCCASIONS.join(", ")}`),
  body("colors").optional().isArray().withMessage("Colors must be a list"),
    body("imageUrl")
    .optional({ values: "falsy" })
    .custom((v) => /^https?:\/\/\S+$/.test(v) || /^\/images\/\S+$/.test(v))
    .withMessage("Image must be a full URL or a path like /images/name.jpg"),
];

// For updates, every field is optional (only validate what is sent)
const productUpdateRules = [
  body("name").optional().trim().notEmpty().withMessage("Product name cannot be empty"),
  body("price").optional().isFloat({ min: 0.01 }).withMessage("Price must be greater than 0"),
  body("stock").optional().isInt({ min: 0 }).withMessage("Stock must be 0 or more"),
  body("occasion").optional().isArray().withMessage("Occasion must be a list"),
  body("occasion.*").isIn(OCCASIONS).withMessage(`Occasion must be one of: ${OCCASIONS.join(", ")}`),
  body("colors").optional().isArray().withMessage("Colors must be a list"),
    body("imageUrl")
    .optional({ values: "falsy" })
    .custom((v) => /^https?:\/\/\S+$/.test(v) || /^\/images\/\S+$/.test(v))
    .withMessage("Image must be a full URL or a path like /images/name.jpg"),
];
const orderRules = [
  body("items").isArray({ min: 1 }).withMessage("Order must have at least one item"),
  body("items.*.product").isMongoId().withMessage("Each item needs a valid product id"),
  body("items.*.quantity").isInt({ min: 1, max: 20 }).withMessage("Quantity must be between 1 and 20"),
  body("deliveryAddress").trim().isLength({ min: 10 }).withMessage("Delivery address must be at least 10 characters"),
  body("note").optional().isString().withMessage("Note must be text"),
];

const orderStatusRules = [
  body("status").isIn(["confirmed", "delivered"]).withMessage("Status must be confirmed or delivered"),
];
const assistantRules = [
  body("occasion")
    .optional({ values: "falsy" })
    .isIn(OCCASIONS)
    .withMessage(`Occasion must be one of: ${OCCASIONS.join(", ")}`),
  body("color")
    .optional({ values: "falsy" })
    .isString().withMessage("Color must be text")
    .trim()
    .toLowerCase(),
  body("budget")
    .optional({ values: "falsy" })
    .isFloat({ min: 1 }).withMessage("Budget must be a positive number"),
];
module.exports = {
  validate, registerRules, loginRules,
  productRules, productUpdateRules,
  orderRules, orderStatusRules,
  assistantRules,
};