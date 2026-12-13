const { body, param } = require("express-validator");

const validateProjectId = [
  param("projectId")
    .matches(/^[a-f\d]{24}$/i)
    .withMessage("Project not found")
];

const createProjectValidators = [
  body("name")
    .isString().withMessage("Project name is required")
    .bail()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("Project name must be between 2 and 120 characters"),
  body("description")
    .optional()
    .isString().withMessage("Description must be text")
    .bail()
    .trim()
    .isLength({ max: 1000 }).withMessage("Description must be at most 1000 characters"),
  body("sourceLabel")
    .optional()
    .isString().withMessage("Source label must be text")
    .bail()
    .trim()
    .notEmpty().withMessage("Source label cannot be empty")
    .isLength({ max: 100 }).withMessage("Source label must be at most 100 characters"),
  body("targetLabel")
    .optional()
    .isString().withMessage("Target label must be text")
    .bail()
    .trim()
    .notEmpty().withMessage("Target label cannot be empty")
    .isLength({ max: 100 }).withMessage("Target label must be at most 100 characters")
];

const updateProjectValidators = [
  ...validateProjectId,
  body("name")
    .optional()
    .isString().withMessage("Project name must be text")
    .bail()
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage("Project name must be between 2 and 120 characters"),
  body("description")
    .optional()
    .isString().withMessage("Description must be text")
    .bail()
    .trim()
    .isLength({ max: 1000 }).withMessage("Description must be at most 1000 characters"),
  body("sourceLabel")
    .optional()
    .isString().withMessage("Source label must be text")
    .bail()
    .trim()
    .notEmpty().withMessage("Source label cannot be empty")
    .isLength({ max: 100 }).withMessage("Source label must be at most 100 characters"),
  body("targetLabel")
    .optional()
    .isString().withMessage("Target label must be text")
    .bail()
    .trim()
    .notEmpty().withMessage("Target label cannot be empty")
    .isLength({ max: 100 }).withMessage("Target label must be at most 100 characters")
];

module.exports = {
  validateProjectId,
  createProjectValidators,
  updateProjectValidators
};
