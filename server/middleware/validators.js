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
  body("imageUrl").optional({ values: "falsy" }).isURL().withMessage("Image URL must be a valid URL"),
];

// For updates, every field is optional (only validate what is sent)
const productUpdateRules = [
  body("name").optional().trim().notEmpty().withMessage("Product name cannot be empty"),
  body("price").optional().isFloat({ min: 0.01 }).withMessage("Price must be greater than 0"),
  body("stock").optional().isInt({ min: 0 }).withMessage("Stock must be 0 or more"),
  body("occasion").optional().isArray().withMessage("Occasion must be a list"),
  body("occasion.*").isIn(OCCASIONS).withMessage(`Occasion must be one of: ${OCCASIONS.join(", ")}`),
  body("colors").optional().isArray().withMessage("Colors must be a list"),
  body("imageUrl").optional({ values: "falsy" }).isURL().withMessage("Image URL must be a valid URL"),
];
module.exports = { validate, registerRules, loginRules, productRules, productUpdateRules };