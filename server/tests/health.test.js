const request = require("supertest");
const createApp = require("../app");

describe("GET /api/health", () => {
  test("preserves the health response contract", async () => {
    const app = createApp({
      clientUrl: "http://localhost:5173",
      jwtSecret: "test-secret-with-more-than-thirty-two-characters"
    });

    const response = await request(app)
      .get("/api/health")
      .expect("Content-Type", /json/)
      .expect(200);

    expect(response.body).toEqual({
      success: true,
      message: "MigrationOps API is running"
    });
  });
});
