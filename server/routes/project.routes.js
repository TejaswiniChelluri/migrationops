const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const validate = require("../middleware/validate.middleware");
const createAuthenticate = require("../middleware/authenticate.middleware");
const createProjectService = require("../services/project.service");
const createProjectController = require("../controllers/project.controller");
const {
  validateProjectId,
  createProjectValidators,
  updateProjectValidators
} = require("../validators/project.validators");

const createProjectRoutes = ({ jwtSecret }) => {
  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const controller = createProjectController(createProjectService());

  router.post(
    "/projects",
    authenticate,
    createProjectValidators,
    validate,
    asyncHandler(controller.create)
  );
  router.get("/projects", authenticate, asyncHandler(controller.list));
  router.get(
    "/projects/:projectId",
    authenticate,
    validateProjectId,
    validate,
    asyncHandler(controller.get)
  );
  router.patch(
    "/projects/:projectId",
    authenticate,
    updateProjectValidators,
    validate,
    asyncHandler(controller.update)
  );
  router.delete(
    "/projects/:projectId",
    authenticate,
    validateProjectId,
    validate,
    asyncHandler(controller.remove)
  );

  return router;
};

module.exports = createProjectRoutes;
