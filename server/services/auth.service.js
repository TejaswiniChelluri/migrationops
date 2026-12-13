const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const AppError = require("../utils/AppError");

const PASSWORD_ROUNDS = 12;
const TOKEN_EXPIRY = "1h";
const DUMMY_PASSWORD_HASH = bcrypt.hash("migrationops-dummy-password", PASSWORD_ROUNDS);

const serializeUser = (user) => ({
  id: user._id.toString(),
  displayName: user.displayName,
  email: user.email
});

const createAuthService = ({ jwtSecret }) => {
  const issueToken = (user) => jwt.sign(
    { sub: user._id.toString() },
    jwtSecret,
    { expiresIn: TOKEN_EXPIRY }
  );

  const createSession = (user) => ({
    user: serializeUser(user),
    token: issueToken(user)
  });

  return {
    async register({ displayName, email, password }) {
      const passwordHash = await bcrypt.hash(password, PASSWORD_ROUNDS);

      try {
        const user = await User.create({ displayName, email, passwordHash });
        return createSession(user);
      } catch (error) {
        if (error.code === 11000 && error.keyPattern?.email) {
          throw new AppError("An account with this email already exists", 409);
        }

        throw error;
      }
    },

    async login({ email, password }) {
      const user = await User.findOne({ email }).select("+passwordHash");

      if (!user) {
        await bcrypt.compare(password, await DUMMY_PASSWORD_HASH);
        throw new AppError("Invalid email or password", 401);
      }

      if (!(await bcrypt.compare(password, user.passwordHash))) {
        throw new AppError("Invalid email or password", 401);
      }

      return createSession(user);
    }
  };
};

module.exports = createAuthService;
