const { body, param, query } = require("express-validator");

const HISTORY_STATUSES = ["pending", "running", "completed", "failed", "interrupted"];
const validatePagination = [
  query("page")
    .optional()
    .isInt({ min: 1, max: 1000000 })
    .withMessage("page must be a positive integer")
    .toInt(),
  query("limit")
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage("limit must be an integer between 1 and 100")
    .toInt()
];

const validateHistoryStatus = [
  query("status")
    .optional()
    .isIn(HISTORY_STATUSES)
    .withMessage("status is not a valid migration status")
];

const validateProjectHistoryQuery = [
  ...validatePagination,
  ...validateHistoryStatus
];

const validateHistoryQuery = [
  ...validatePagination,
  ...validateHistoryStatus,
  query("projectId")
    .optional()
    .matches(/^[a-f\d]{24}$/i)
    .withMessage("projectId is invalid")
];

const validateProjectId = [
  param("projectId")
    .matches(/^[a-f\d]{24}$/i)
    .withMessage("Project not found")
];

const validateJobId = [
  param("jobId")
    .matches(/^[a-f\d]{24}$/i)
    .withMessage("Migration job not found")
];

const validateStartMigration = [
  body("recordCount")
    .optional()
    .isInt({ min: 1, max: 10000 })
    .withMessage("recordCount must be an integer between 1 and 10000")
    .toInt(),
  body("batchSize")
    .optional()
    .isInt({ min: 1, max: 1000 })
    .withMessage("batchSize must be an integer between 1 and 1000")
    .toInt()
];

module.exports = {
  validateProjectId,
  validateJobId,
  validateStartMigration,
  validatePagination,
  validateProjectHistoryQuery,
  validateHistoryQuery
};
