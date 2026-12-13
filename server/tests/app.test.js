const express = require("express");
const request = require("supertest");
const AppError = require("../utils/AppError");
const asyncHandler = require("../utils/asyncHandler");
const createApp = require("../app");
const errorHandler = require("../middleware/error.middleware");
const notFound = require("../middleware/notFound.middleware");

describe("application middleware", () => {
  test("returns a JSON 404 for an unknown route", async () => {
    const app = createApp({
      clientUrl: "http://localhost:5173",
      jwtSecret: "test-secret-with-more-than-thirty-two-characters"
    });

    const response = await request(app)
      .get("/api/not-registered")
      .expect("Content-Type", /json/)
      .expect(404);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 404,
      message: "Route not found: GET /api/not-registered"
    });

    await request(app)
      .get("/api/projects/unknown/extra")
      .expect("Content-Type", /json/)
      .expect(404);
  });

  test("forwards operational errors and rejected async handlers", async () => {
    const app = express();
    app.get("/failure", asyncHandler(async () => {
      throw new AppError("Request rejected", 422, { field: "name" });
    }));
    app.use(notFound);
    app.use(errorHandler);

    const response = await request(app).get("/failure").expect(422);

    expect(response.body).toMatchObject({
      success: false,
      statusCode: 422,
      message: "Request rejected",
      details: { field: "name" }
    });
  });

  test("hides unexpected error messages in production responses", async () => {
    const previousNodeEnv = process.env.NODE_ENV;
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    process.env.NODE_ENV = "production";

    try {
      const app = express();
      app.get("/failure", asyncHandler(async () => {
        throw new Error("sensitive internal detail");
      }));
      app.use(errorHandler);

      const response = await request(app).get("/failure").expect(500);

      expect(response.body).toEqual({
        success: false,
        statusCode: 500,
        message: "Internal server error"
      });
    } finally {
      if (previousNodeEnv === undefined) {
        delete process.env.NODE_ENV;
      } else {
        process.env.NODE_ENV = previousNodeEnv;
      }
      consoleError.mockRestore();
    }
  });

  test("does not expose internal messages or stacks in non-production responses", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    const app = express();
    app.get("/failure", asyncHandler(async () => {
      throw new Error("sensitive database connection detail");
    }));
    app.use(errorHandler);

    try {
      const response = await request(app).get("/failure").expect(500);

      expect(response.body).toEqual({
        success: false,
        statusCode: 500,
        message: "Internal server error"
      });
    } finally {
      consoleError.mockRestore();
    }
  });

  test("does not connect to MongoDB or listen when the server module is imported", () => {
    const previousMongoUri = process.env.MONGO_URI;
    const previousJwtSecret = process.env.JWT_SECRET;
    const mockConnectDB = jest.fn();
    let listenSpy;

    process.env.MONGO_URI = "mongodb+srv://test.example/database";
    process.env.JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
    jest.doMock("../config/db", () => mockConnectDB);

    try {
      jest.isolateModules(() => {
        const isolatedExpress = require("express");
        listenSpy = jest.spyOn(isolatedExpress.application, "listen");
        const app = require("../server");

        expect(typeof app).toBe("function");
        expect(mockConnectDB).not.toHaveBeenCalled();
        expect(listenSpy).not.toHaveBeenCalled();
      });
    } finally {
      jest.dontMock("../config/db");
      if (previousMongoUri === undefined) {
        delete process.env.MONGO_URI;
      } else {
        process.env.MONGO_URI = previousMongoUri;
      }
      if (previousJwtSecret === undefined) {
        delete process.env.JWT_SECRET;
      } else {
        process.env.JWT_SECRET = previousJwtSecret;
      }
      listenSpy?.mockRestore();
    }
  });
});
