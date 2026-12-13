const { validationResult } = require("express-validator");
const AppError = require("../utils/AppError");

const validate = (req, res, next) => {
  const result = validationResult(req);

  if (!result.isEmpty()) {
    const details = result.array({ onlyFirstError: true }).map(({ path, msg }) => ({
      field: path,
      message: msg
    }));

    return next(new AppError("Request validation failed", 400, details));
  }

  return next();
};

module.exports = validate;
