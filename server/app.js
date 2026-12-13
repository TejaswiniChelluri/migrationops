const express = require("express");
const cors = require("cors");
const morgan = require("morgan");
const createApiRoutes = require("./routes");
const notFound = require("./middleware/notFound.middleware");
const errorHandler = require("./middleware/error.middleware");

const createApp = ({ clientUrl, jwtSecret }) => {
  const app = express();

  app.use(cors({ origin: clientUrl }));
  app.use(express.json());
  app.use(morgan("dev"));

  app.use("/api", createApiRoutes({ jwtSecret }));
  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = createApp;
