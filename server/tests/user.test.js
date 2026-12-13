const User = require("../models/User");

describe("User model", () => {
  test("normalizes email and validates required profile fields", () => {
    const user = new User({
      displayName: "  Migration Operator  ",
      email: "  TEST@EXAMPLE.COM ",
      passwordHash: `$2b$10$${"A".repeat(53)}`
    });

    expect(user.validateSync()).toBeUndefined();
    expect(user.displayName).toBe("Migration Operator");
    expect(user.email).toBe("test@example.com");
  });

  test("does not select or serialize the password hash", () => {
    const user = new User({
      displayName: "Migration Operator",
      email: "operator@example.com",
      passwordHash: `$2b$10$${"A".repeat(53)}`
    });

    expect(User.schema.path("passwordHash").options.select).toBe(false);
    expect(user.toJSON()).not.toHaveProperty("passwordHash");
    expect(user.toObject()).not.toHaveProperty("passwordHash");
    expect(user.toJSON()).not.toHaveProperty("__v");
  });

  test("rejects malformed email and un-hashed password values", () => {
    const user = new User({
      displayName: "Migration Operator",
      email: "not-an-email",
      passwordHash: "plain-text-password"
    });

    const error = user.validateSync();

    expect(error.errors.email).toBeDefined();
    expect(error.errors.passwordHash).toBeDefined();
  });
});
