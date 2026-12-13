const AppError = require("../utils/AppError");

const DEFAULT_WINDOW_MS = 15 * 60 * 1000;
const DEFAULT_MAX_ATTEMPTS = 10;
const MAX_TRACKED_IPS = 10000;

const createAuthRateLimit = ({
  windowMs = DEFAULT_WINDOW_MS,
  maxAttempts = DEFAULT_MAX_ATTEMPTS
} = {}) => {
  const attempts = new Map();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    let bucket = attempts.get(key);

    if (!bucket || bucket.resetAt <= now) {
      bucket = { count: 0, resetAt: now + windowMs };
      attempts.delete(key);
      attempts.set(key, bucket);
    }

    bucket.count += 1;

    if (attempts.size > MAX_TRACKED_IPS) {
      attempts.delete(attempts.keys().next().value);
    }

    if (bucket.count > maxAttempts) {
      res.set("Retry-After", String(Math.ceil((bucket.resetAt - now) / 1000)));
      return next(new AppError("Too many authentication attempts; try again later", 429));
    }

    return next();
  };
};

module.exports = createAuthRateLimit;
