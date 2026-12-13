jest.mock("../models/User", () => ({
  create: jest.fn(),
  findOne: jest.fn(),
  findById: jest.fn()
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const createApp = require("../app");
const createAuthRateLimit = require("../middleware/authRateLimit.middleware");

const JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
const user = {
  _id: { toString: () => "user-123" },
  displayName: "Migration Operator",
  email: "operator@example.com",
  passwordHash: "$2b$12$placeholder"
};
const app = createApp({ clientUrl: "http://localhost:5173", jwtSecret: JWT_SECRET });

beforeEach(() => {
  jest.clearAllMocks();
});

describe("authentication API", () => {
  test("registers with a password hash and returns a safe user plus expiring token", async () => {
    User.create.mockResolvedValue(user);

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        displayName: "  Migration Operator ",
        email: " OPERATOR@example.com ",
        password: "correct-horse-battery"
      })
      .expect(201);

    expect(User.create).toHaveBeenCalledWith(expect.objectContaining({
      displayName: "Migration Operator",
      email: "operator@example.com",
      passwordHash: expect.stringMatching(/^\$2[aby]\$/)
    }));
    expect(response.body.data.user).toEqual({
      id: "user-123",
      displayName: "Migration Operator",
      email: "operator@example.com"
    });
    expect(response.body.data.user).not.toHaveProperty("passwordHash");
    expect(jwt.verify(response.body.data.token, JWT_SECRET).sub).toBe("user-123");
    expect(jwt.decode(response.body.data.token).exp).toBeDefined();
  });

  test("reports duplicate email as conflict", async () => {
    User.create.mockRejectedValue({ code: 11000, keyPattern: { email: 1 } });

    const response = await request(app)
      .post("/api/auth/register")
      .send({
        displayName: "Migration Operator",
        email: "operator@example.com",
        password: "correct-horse-battery"
      })
      .expect(409);

    expect(response.body.message).toBe("An account with this email already exists");
  });

  test("rejects invalid registration input before creating a user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({ displayName: "", email: "invalid", password: "short" })
      .expect(400);

    expect(response.body.details).toEqual(expect.arrayContaining([
      expect.objectContaining({ field: "email" }),
      expect.objectContaining({ field: "password" })
    ]));
    expect(User.create).not.toHaveBeenCalled();
  });

  test("logs in with a valid password and uses a generic invalid-credentials response", async () => {
    const bcrypt = require("bcryptjs");
    user.passwordHash = await bcrypt.hash("correct-horse-battery", 4);
    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    const response = await request(app)
      .post("/api/auth/login")
      .send({ email: "OPERATOR@example.com", password: "correct-horse-battery" })
      .expect(200);

    expect(response.body.data.user.email).toBe("operator@example.com");
    expect(jwt.verify(response.body.data.token, JWT_SECRET).sub).toBe("user-123");

    User.findOne.mockReturnValue({ select: jest.fn().mockResolvedValue(null) });
    const invalidResponse = await request(app)
      .post("/api/auth/login")
      .send({ email: "missing@example.com", password: "wrong-password" })
      .expect(401);

    expect(invalidResponse.body.message).toBe("Invalid email or password");
  });

  test("protects the current-user endpoint and returns only safe fields", async () => {
    const token = jwt.sign({ sub: "user-123" }, JWT_SECRET, { expiresIn: "1h" });
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(user) });

    await request(app).get("/api/auth/me").expect(401);

    const response = await request(app)
      .get("/api/auth/me")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.data.user).toEqual({
      id: "user-123",
      displayName: "Migration Operator",
      email: "operator@example.com"
    });
    expect(response.body.data.user).not.toHaveProperty("passwordHash");

    await request(app)
      .get("/api/auth/me")
      .set("Authorization", "Bearer invalid-token")
      .expect(401);
  });

  test("limits repeated authentication attempts and sets Retry-After", (done) => {
    const limiter = createAuthRateLimit({ maxAttempts: 1, windowMs: 60000 });
    const req = { ip: "127.0.0.1" };
    const res = { set: jest.fn() };
    const next = jest.fn();

    limiter(req, res, next);
    expect(next).toHaveBeenCalledWith();

    limiter(req, res, next);
    expect(res.set).toHaveBeenCalledWith("Retry-After", expect.any(String));
    expect(next.mock.calls[1][0].statusCode).toBe(429);
    done();
  });
});
