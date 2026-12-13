const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const createAuthenticate = require("../middleware/authenticate.middleware");
const createDashboardService = require("../services/dashboard.service");
const createDashboardController = require("../controllers/dashboard.controller");

const createDashboardRoutes = ({ jwtSecret }) => {
  const router = express.Router();
  const authenticate = createAuthenticate({ jwtSecret });
  const controller = createDashboardController(createDashboardService());

  router.get("/dashboard", authenticate, asyncHandler(controller.getMetrics));

  return router;
};

module.exports = createDashboardRoutes;
