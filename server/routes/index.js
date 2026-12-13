const express = require("express");
const healthRoutes = require("./health.routes");
const createAuthRoutes = require("./auth.routes");
const createProjectRoutes = require("./project.routes");
const createDashboardRoutes = require("./dashboard.routes");
const createMigrationRoutes = require("./migration.routes");

const createApiRoutes = (config) => {
  const router = express.Router();

  router.use(healthRoutes);
  router.use(createAuthRoutes(config));
  router.use(createProjectRoutes(config));
  router.use(createDashboardRoutes(config));
  router.use(createMigrationRoutes(config));

  return router;
};

module.exports = createApiRoutes;
