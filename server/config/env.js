require("dotenv").config();

const DEFAULT_PORT = 5000;
const DEFAULT_CLIENT_URL = "http://localhost:5173";
const MIN_JWT_SECRET_LENGTH = 32;

const loadConfig = (environment = process.env) => {
  const mongoUri = environment.MONGO_URI;

  if (typeof mongoUri !== "string" || mongoUri.trim() === "") {
    throw new Error("Missing required environment variable: MONGO_URI");
  }

  const jwtSecret = environment.JWT_SECRET;

  if (
    typeof jwtSecret !== "string"
    || jwtSecret.length < MIN_JWT_SECRET_LENGTH
    || jwtSecret.trim() !== jwtSecret
    || /\s/.test(jwtSecret)
  ) {
    throw new Error("JWT_SECRET must be at least 32 characters with no whitespace");
  }

  const port = environment.PORT ? Number(environment.PORT) : DEFAULT_PORT;

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("PORT must be an integer between 1 and 65535");
  }

  return {
    mongoUri,
    jwtSecret,
    port,
    clientUrl: environment.CLIENT_URL || DEFAULT_CLIENT_URL
  };
};

module.exports = loadConfig;
