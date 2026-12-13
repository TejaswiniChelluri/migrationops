jest.mock("../models/User", () => ({
  findById: jest.fn()
}));

jest.mock("../models/MigrationProject", () => ({
  countDocuments: jest.fn()
}));

jest.mock("../models/MigrationJob", () => ({
  countDocuments: jest.fn(),
  find: jest.fn()
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const MigrationProject = require("../models/MigrationProject");
const MigrationJob = require("../models/MigrationJob");
const createApp = require("../app");

const JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
const OWNER_ID = "507f1f77bcf86cd799439011";
const owner = {
  _id: OWNER_ID,
  displayName: "Owner",
  email: "owner@example.com"
};
const token = jwt.sign({ sub: OWNER_ID }, JWT_SECRET);
const app = createApp({ clientUrl: "http://localhost:5173", jwtSecret: JWT_SECRET });

const setRecentJobs = (jobs) => {
  const query = {
    sort: jest.fn(),
    limit: jest.fn(),
    select: jest.fn()
  };
  query.sort.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.select.mockResolvedValue(jobs);
  MigrationJob.find.mockReturnValue(query);
  return query;
};

beforeEach(() => {
  jest.clearAllMocks();
  User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(owner) });
});

describe("owner-scoped dashboard", () => {
  test("returns owner metrics and bounded recent migration activity", async () => {
    const createdAt = new Date("2026-01-02T03:04:05.000Z");
    const recentJobs = [{
      _id: { toString: () => "job-1" },
      project: { toString: () => "project-1" },
      projectName: "Legacy refresh",
      status: "completed",
      recordCount: 1000,
      processedRecords: 1000,
      createdAt,
      startedAt: createdAt,
      completedAt: createdAt,
      owner: "should-not-be-returned"
    }];
    const recentJobsQuery = setRecentJobs(recentJobs);

    MigrationProject.countDocuments.mockResolvedValue(4);
    MigrationJob.countDocuments
      .mockResolvedValueOnce(12)
      .mockResolvedValueOnce(7)
      .mockResolvedValueOnce(2);

    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.data).toEqual({
      totalProjects: 4,
      totalMigrationJobs: 12,
      successfulMigrations: 7,
      failedMigrations: 2,
      recentActivity: [{
        jobId: "job-1",
        projectId: "project-1",
        projectName: "Legacy refresh",
        status: "completed",
        recordCount: 1000,
        processedRecords: 1000,
        createdAt: createdAt.toISOString(),
        startedAt: createdAt.toISOString(),
        completedAt: createdAt.toISOString()
      }]
    });

    expect(MigrationProject.countDocuments).toHaveBeenCalledWith({ owner: OWNER_ID });
    expect(MigrationJob.countDocuments).toHaveBeenNthCalledWith(1, { owner: OWNER_ID });
    expect(MigrationJob.countDocuments).toHaveBeenNthCalledWith(2, {
      owner: OWNER_ID,
      status: "completed"
    });
    expect(MigrationJob.countDocuments).toHaveBeenNthCalledWith(3, {
      owner: OWNER_ID,
      status: "failed"
    });
    expect(MigrationJob.find).toHaveBeenCalledWith({ owner: OWNER_ID });
    expect(recentJobsQuery.sort).toHaveBeenCalledWith({ createdAt: -1 });
    expect(recentJobsQuery.limit).toHaveBeenCalledWith(10);
    expect(recentJobsQuery.select).toHaveBeenCalledWith(
      "project projectName status recordCount processedRecords createdAt startedAt completedAt"
    );
  });

  test("returns zero metrics and empty activity for an account with no data", async () => {
    MigrationProject.countDocuments.mockResolvedValue(0);
    MigrationJob.countDocuments.mockResolvedValue(0);
    setRecentJobs([]);

    const response = await request(app)
      .get("/api/dashboard")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(response.body.data).toEqual({
      totalProjects: 0,
      totalMigrationJobs: 0,
      successfulMigrations: 0,
      failedMigrations: 0,
      recentActivity: []
    });
  });

  test("requires authentication", async () => {
    await request(app).get("/api/dashboard").expect(401);
    expect(MigrationJob.countDocuments).not.toHaveBeenCalled();
  });
});
