const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const validate = require("../middleware/validate.middleware");
const createAuthenticate = require("../middleware/authenticate.middleware");
const createMigrationService = require("../services/migration.service");
const createMigrationController = require("../controllers/migration.controller");
const {
  validateProjectId,
  validateJobId,
  validateStartMigration,
  validatePagination,
  validateProjectHistoryQuery,
  validateHistoryQuery
} = require("../validators/migration.validators");

const createMigrationRoutes = ({ jwtSecret }) => {
  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const controller = createMigrationController(createMigrationService());

  router.post(
    "/projects/:projectId/migrations",
    authenticate,
    validateProjectId,
    validateStartMigration,
    validate,
    asyncHandler(controller.start)
  );
  router.get(
    "/projects/:projectId/migrations",
    authenticate,
    validateProjectId,
    validate,
    asyncHandler(controller.listForProject)
  );
  router.get(
    "/projects/:projectId/migrations/history",
    authenticate,
    validateProjectId,
    validateProjectHistoryQuery,
    validate,
    asyncHandler(controller.getProjectHistory)
  );
  router.get(
    "/migrations/history",
    authenticate,
    validateHistoryQuery,
    validate,
    asyncHandler(controller.getHistory)
  );
  router.get(
    "/migrations/:jobId/logs",
    authenticate,
    validateJobId,
    validatePagination,
    validate,
    asyncHandler(controller.getLogs)
  );
  router.get(
    "/migrations/:jobId/validation",
    authenticate,
    validateJobId,
    validate,
    asyncHandler(controller.validate)
  );
  router.get(
    "/migrations/:jobId",
    authenticate,
    validateJobId,
    validate,
    asyncHandler(controller.get)
  );

  return router;
};

module.exports = createMigrationRoutes;
