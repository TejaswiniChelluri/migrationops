const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const User = require("../models/User");

const createAuthenticate = ({ jwtSecret }) => asyncHandler(async (req, res, next) => {
  const authorization = req.get("authorization");
  const match = authorization?.match(/^Bearer ([^\s]+)$/i);

  if (!match) {
    throw new AppError("Authentication required", 401);
  }

  let payload;

  try {
    payload = jwt.verify(match[1], jwtSecret);
  } catch {
    throw new AppError("Invalid or expired authentication token", 401);
  }

  if (typeof payload.sub !== "string") {
    throw new AppError("Invalid or expired authentication token", 401);
  }

  const user = await User.findById(payload.sub).select("_id displayName email");

  if (!user) {
    throw new AppError("Invalid or expired authentication token", 401);
  }

  req.user = user;
  return next();
});

module.exports = createAuthenticate;
