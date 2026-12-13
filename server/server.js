const loadConfig = require("./config/env");
const config = loadConfig();
const connectDB = require("./config/db");
const createApp = require("./app");
const createMigrationService = require("./services/migration.service");
const app = createApp(config);

// Start server after database connection
const startServer = async () => {
  await connectDB(config.mongoUri);
  await createMigrationService().reconcileInterruptedJobs();

  app.listen(config.port, () => {
    console.log(`Server running on port ${config.port}`);
  });
};

if (require.main === module) {
  startServer();
}

module.exports = app;
module.exports.startServer = startServer;