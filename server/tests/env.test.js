const loadConfig = require("../config/env");

describe("environment configuration", () => {
  test("loads provided settings", () => {
    const config = loadConfig({
      MONGO_URI: "mongodb+srv://test.example/database",
      JWT_SECRET: "test-secret-with-more-than-thirty-two-characters",
      PORT: "6000",
      CLIENT_URL: "https://client.example"
    });

    expect(config).toEqual({
      mongoUri: "mongodb+srv://test.example/database",
      jwtSecret: "test-secret-with-more-than-thirty-two-characters",
      port: 6000,
      clientUrl: "https://client.example"
    });
  });

  test("uses the default port and client origin", () => {
    const config = loadConfig({
      MONGO_URI: "mongodb+srv://test.example/database",
      JWT_SECRET: "test-secret-with-more-than-thirty-two-characters"
    });

    expect(config.port).toBe(5000);
    expect(config.clientUrl).toBe("http://localhost:5173");
  });

  test("rejects a missing MongoDB URI without including its value in the error", () => {
    expect(() => loadConfig({})).toThrow("Missing required environment variable: MONGO_URI");
  });

  test("rejects a missing or weak JWT secret without exposing it", () => {
    expect(() => loadConfig({
      MONGO_URI: "mongodb+srv://test.example/database"
    })).toThrow("JWT_SECRET must be at least 32 characters with no whitespace");

    const invalidSecrets = [
      "too-short-secret",
      "                                ",
      ` ${"a".repeat(32)}`,
      `${"a".repeat(32)} `
    ];

    for (const secret of invalidSecrets) {
      expect(() => loadConfig({
        MONGO_URI: "mongodb+srv://test.example/database",
        JWT_SECRET: secret
      })).toThrow("JWT_SECRET must be at least 32 characters with no whitespace");
    }
  });

  test.each(["0", "65536", "invalid", "1.5"])(
    "rejects invalid PORT value %s",
    (port) => {
      expect(() => loadConfig({
        MONGO_URI: "mongodb+srv://test.example/database",
        JWT_SECRET: "test-secret-with-more-than-thirty-two-characters",
        PORT: port
      })).toThrow("PORT must be an integer between 1 and 65535");
    }
  );
});
