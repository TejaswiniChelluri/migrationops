const express = require("express");
const asyncHandler = require("../utils/asyncHandler");
const validate = require("../middleware/validate.middleware");
const createAuthenticate = require("../middleware/authenticate.middleware");
const createAuthRateLimit = require("../middleware/authRateLimit.middleware");
const createAuthService = require("../services/auth.service");
const createAuthController = require("../controllers/auth.controller");
const { registerValidators, loginValidators } = require("../validators/auth.validators");

const createAuthRoutes = ({ jwtSecret }) => {
  const router = express.Router();
  const controller = createAuthController(createAuthService({ jwtSecret }));
  const authenticate = createAuthenticate({ jwtSecret });
  const authRateLimit = createAuthRateLimit();

  router.post(
    "/auth/register",
    authRateLimit,
    registerValidators,
    validate,
    asyncHandler(controller.register)
  );
  router.post(
    "/auth/login",
    authRateLimit,
    loginValidators,
    validate,
    asyncHandler(controller.login)
  );
  router.get("/auth/me", authenticate, controller.me);

  return router;
};

module.exports = createAuthRoutes;
