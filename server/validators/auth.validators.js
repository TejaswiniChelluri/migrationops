const { body } = require("express-validator");

const registerValidators = [
  body("displayName")
    .isString().withMessage("Display name is required")
    .bail()
    .trim()
    .notEmpty().withMessage("Display name is required")
    .isLength({ max: 80 }).withMessage("Display name must be at most 80 characters"),
  body("email")
    .isString().withMessage("A valid email is required")
    .bail()
    .trim()
    .normalizeEmail()
    .isEmail().withMessage("A valid email is required")
    .isLength({ max: 254 }).withMessage("Email must be at most 254 characters"),
  body("password")
    .isString().withMessage("Password is required")
    .bail()
    .isLength({ min: 8, max: 72 }).withMessage("Password must be between 8 and 72 characters")
    .custom((password) => Buffer.byteLength(password, "utf8") <= 72)
    .withMessage("Password must be at most 72 bytes")
];

const loginValidators = [
  body("email")
    .isString().withMessage("A valid email is required")
    .bail()
    .trim()
    .normalizeEmail()
    .isEmail().withMessage("A valid email is required")
    .isLength({ max: 254 }).withMessage("Email must be at most 254 characters"),
  body("password")
    .isString().withMessage("Password is required")
    .bail()
    .notEmpty().withMessage("Password is required")
    .isLength({ max: 72 }).withMessage("Password must be at most 72 characters")
    .custom((password) => Buffer.byteLength(password, "utf8") <= 72)
    .withMessage("Password must be at most 72 bytes")
];

module.exports = { registerValidators, loginValidators };
