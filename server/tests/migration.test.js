jest.mock("../models/MigrationProject", () => ({
  findOne: jest.fn()
}));

jest.mock("../models/MigrationJob", () => ({
  create: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  updateOne: jest.fn(),
  updateMany: jest.fn()
}));

jest.mock("../models/MigrationLog", () => ({
  create: jest.fn(),
  countDocuments: jest.fn(),
  find: jest.fn()
}));

jest.mock("../models/User", () => ({
  findById: jest.fn()
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const AppError = require("../utils/AppError");
const MigrationProject = require("../models/MigrationProject");
const MigrationJob = require("../models/MigrationJob");
const MigrationLog = require("../models/MigrationLog");
const User = require("../models/User");
const createMigrationService = require("../services/migration.service");
const createApp = require("../app");

const JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
const OWNER_ID = "507f1f77bcf86cd799439011";
const PROJECT_ID = "507f191e810c19729de860ea";
const JOB_ID = "507f191e810c19729de860eb";
const project = {
  _id: PROJECT_ID,
  owner: OWNER_ID,
  name: "Migration sample"
};
const job = {
  _id: { toString: () => JOB_ID },
  owner: OWNER_ID,
  project: { toString: () => PROJECT_ID },
  projectName: project.name,
  recordCount: 250,
  batchSize: 100,
  status: "pending",
  processedRecords: 0,
  successfulRecords: 0,
  failedRecords: 0,
  progressPercent: 0,
  createdAt: new Date("2026-01-02T03:04:05.000Z")
};
const token = jwt.sign({ sub: OWNER_ID }, JWT_SECRET);

const createQuery = (result) => {
  const query = {
    sort: jest.fn(),
    skip: jest.fn(),
    limit: jest.fn(),
    select: jest.fn()
  };
  query.sort.mockReturnValue(query);
  query.skip.mockReturnValue(query);
  query.limit.mockReturnValue(query);
  query.select.mockResolvedValue(result);
  return query;
};

beforeEach(() => {
  jest.clearAllMocks();
  MigrationJob.limits = {
    defaultRecordCount: 1000,
    defaultBatchSize: 100,
    maxRecordCount: 10000,
    maxBatchSize: 1000
  };
});

describe("simulated migration service", () => {
  test("starts only for an owned project and applies approved defaults", async () => {
    const schedule = jest.fn();
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.create.mockResolvedValue(job);
    const service = createMigrationService({ schedule });

    const started = await service.start(OWNER_ID, PROJECT_ID);

    expect(MigrationProject.findOne).toHaveBeenCalledWith({
      _id: PROJECT_ID,
      owner: OWNER_ID
    });
    expect(MigrationJob.create).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: PROJECT_ID,
      projectName: project.name,
      recordCount: 1000,
      batchSize: 100,
      status: "pending",
      active: true
    });
    expect(started.status).toBe("pending");
    expect(schedule).toHaveBeenCalledTimes(1);
  });

  test("normalizes a null request body to default simulation settings", async () => {
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.create.mockResolvedValue({ ...job, recordCount: 1000, batchSize: 100 });
    const service = createMigrationService({ schedule: jest.fn() });

    await expect(service.start(OWNER_ID, PROJECT_ID, null)).resolves.toMatchObject({
      recordCount: 1000,
      batchSize: 100
    });
    expect(MigrationJob.create).toHaveBeenCalledWith(expect.objectContaining({
      recordCount: 1000,
      batchSize: 100
    }));
  });

  test("maps the active-project unique-index conflict to HTTP-friendly 409", async () => {
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.create.mockRejectedValue({ code: 11000 });

    const service = createMigrationService({ schedule: jest.fn() });

    await expect(service.start(OWNER_ID, PROJECT_ID, {
      recordCount: 1200,
      batchSize: 250
    })).rejects.toMatchObject({
      statusCode: 409,
      message: "A migration is already active for this project"
    });
  });

  test("runs sequential batches and persists progress and batch logs", async () => {
    const yieldToEventLoop = jest.fn().mockResolvedValue();
    MigrationJob.findOneAndUpdate.mockResolvedValue(job);
    MigrationJob.updateOne.mockResolvedValue({ matchedCount: 1 });
    MigrationLog.create.mockResolvedValue({});

    const service = createMigrationService({ yieldToEventLoop });
    const result = await service.runJob(JOB_ID);

    expect(MigrationJob.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: JOB_ID, status: "pending", active: true },
      { $set: { status: "running", startedAt: expect.any(Date) } },
      { new: true }
    );
    expect(MigrationLog.create.mock.calls.map(([entry]) => ({
      batchNumber: entry.batchNumber,
      firstRecord: entry.firstRecord,
      lastRecord: entry.lastRecord,
      processedRecords: entry.processedRecords
    }))).toEqual([
      { batchNumber: 1, firstRecord: 1, lastRecord: 100, processedRecords: 100 },
      { batchNumber: 2, firstRecord: 101, lastRecord: 200, processedRecords: 100 },
      { batchNumber: 3, firstRecord: 201, lastRecord: 250, processedRecords: 50 }
    ]);
    expect(MigrationJob.updateOne).toHaveBeenCalledTimes(4);
    expect(MigrationJob.updateOne).toHaveBeenNthCalledWith(
      1,
      { _id: job._id, status: "running", active: true },
      {
        $set: {
          processedRecords: 100,
          successfulRecords: 95,
          failedRecords: 5,
          progressPercent: 40
        }
      }
    );
    expect(MigrationJob.updateOne).toHaveBeenNthCalledWith(
      4,
      { _id: job._id, status: "running", active: true },
      {
        $set: {
          status: "completed",
          active: false,
          progressPercent: 100,
          completedAt: expect.any(Date)
        }
      }
    );
    expect(yieldToEventLoop).toHaveBeenCalledTimes(2);
    expect(result).toMatchObject({
      id: JOB_ID,
      status: "completed",
      processedRecords: 250,
      successfulRecords: 236,
      failedRecords: 14,
      progressPercent: 100
    });
  });

  test("marks a job failed and releases its active lock after worker errors", async () => {
    MigrationJob.findOneAndUpdate.mockResolvedValue(job);
    MigrationLog.create.mockRejectedValue(new Error("internal storage failure"));
    MigrationJob.updateOne.mockResolvedValue({ matchedCount: 1 });

    const result = await createMigrationService().runJob(JOB_ID);

    expect(result).toBeNull();
    expect(MigrationJob.updateOne).toHaveBeenCalledWith(
      { _id: job._id, active: true },
      {
        $set: {
          status: "failed",
          active: false,
          errorMessage: "Simulation could not complete",
          completedAt: expect.any(Date)
        }
      }
    );
  });

  test("does not report completion if the active job was interrupted concurrently", async () => {
    MigrationJob.findOneAndUpdate.mockResolvedValue({
      ...job,
      recordCount: 1,
      batchSize: 1
    });
    MigrationJob.updateOne
      .mockResolvedValueOnce({ matchedCount: 1 })
      .mockResolvedValueOnce({ matchedCount: 0 })
      .mockResolvedValueOnce({ matchedCount: 0 });
    MigrationLog.create.mockResolvedValue({});

    const result = await createMigrationService().runJob(JOB_ID);

    expect(result).toBeNull();
    expect(MigrationJob.updateOne).toHaveBeenNthCalledWith(
      2,
      { _id: job._id, status: "running", active: true },
      {
        $set: {
          status: "completed",
          active: false,
          progressPercent: 100,
          completedAt: expect.any(Date)
        }
      }
    );
    expect(MigrationJob.updateOne).toHaveBeenNthCalledWith(
      3,
      { _id: job._id, active: true },
      expect.objectContaining({
        $set: expect.objectContaining({
          status: "failed",
          active: false
        })
      })
    );
  });

  test("reconciles persisted pending and running jobs after a restart", async () => {
    MigrationJob.updateMany.mockResolvedValue({ modifiedCount: 2 });

    await createMigrationService().reconcileInterruptedJobs();

    expect(MigrationJob.updateMany).toHaveBeenCalledWith(
      { status: { $in: ["pending", "running"] } },
      {
        $set: {
          status: "interrupted",
          active: false,
          errorMessage: "Interrupted by server restart",
          completedAt: expect.any(Date)
        }
      }
    );
  });

  test("scopes job reads and project history to the owner", async () => {
    const query = { sort: jest.fn() };
    query.sort.mockResolvedValue([job]);
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.find.mockReturnValue(query);
    MigrationJob.findOne.mockResolvedValue(job);

    const service = createMigrationService();
    await service.listForProject(OWNER_ID, PROJECT_ID);
    await service.get(OWNER_ID, JOB_ID);

    expect(MigrationProject.findOne).toHaveBeenCalledWith({
      _id: PROJECT_ID,
      owner: OWNER_ID
    });
    expect(MigrationJob.find).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: PROJECT_ID
    });
    expect(MigrationJob.findOne).toHaveBeenCalledWith({
      _id: JOB_ID,
      owner: OWNER_ID
    });
  });

  test("returns paginated, owner-scoped execution logs", async () => {
    const log = {
      batchNumber: 3,
      firstRecord: 201,
      lastRecord: 250,
      processedRecords: 50,
      successfulRecords: 47,
      failedRecords: 3,
      message: "3 record(s) failed deterministic simulation checks",
      createdAt: new Date("2026-01-02T03:04:05.000Z")
    };
    const query = createQuery([log]);
    MigrationJob.findOne.mockResolvedValue(job);
    MigrationLog.countDocuments.mockResolvedValue(21);
    MigrationLog.find.mockReturnValue(query);

    const result = await createMigrationService().getLogs(OWNER_ID, JOB_ID, {
      page: 2,
      limit: 10
    });

    expect(MigrationJob.findOne).toHaveBeenCalledWith({ _id: JOB_ID, owner: OWNER_ID });
    expect(MigrationLog.countDocuments).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: job.project,
      job: job._id
    });
    expect(MigrationLog.find).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: job.project,
      job: job._id
    });
    expect(query.sort).toHaveBeenCalledWith({ batchNumber: 1, _id: 1 });
    expect(query.skip).toHaveBeenCalledWith(10);
    expect(query.limit).toHaveBeenCalledWith(10);
    expect(result.pagination).toEqual({
      page: 2,
      pageSize: 10,
      totalRecords: 21,
      totalPages: 3
    });
    expect(result.logs[0]).toMatchObject({
      batchNumber: 3,
      failedRecords: 3
    });
  });

  test("returns filtered, paginated history only for the owner", async () => {
    const query = createQuery([job]);
    MigrationJob.countDocuments.mockResolvedValue(25);
    MigrationJob.find.mockReturnValue(query);
    MigrationProject.findOne.mockResolvedValue(project);

    const result = await createMigrationService().getHistory(OWNER_ID, {
      projectId: PROJECT_ID,
      status: "completed",
      page: 2,
      limit: 5
    });

    expect(MigrationProject.findOne).toHaveBeenCalledWith({
      _id: PROJECT_ID,
      owner: OWNER_ID
    });
    expect(MigrationJob.countDocuments).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: PROJECT_ID,
      status: "completed"
    });
    expect(MigrationJob.find).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: PROJECT_ID,
      status: "completed"
    });
    expect(query.sort).toHaveBeenCalledWith({ createdAt: -1, _id: -1 });
    expect(query.skip).toHaveBeenCalledWith(5);
    expect(query.limit).toHaveBeenCalledWith(5);
    expect(result.pagination).toEqual({
      page: 2,
      pageSize: 5,
      totalRecords: 25,
      totalPages: 5
    });
  });

  test("persists a reconciliation report and returns a failed report on count mismatch", async () => {
    const completedJob = {
      ...job,
      status: "completed",
      recordCount: 250,
      successfulRecords: 236,
      failedRecords: 14
    };
    const savedJob = {
      ...completedJob,
      validation: {
        sourceRecordCount: 250,
        targetRecordCount: 236,
        successRate: 94.4,
        status: "failed",
        validatedAt: new Date("2026-01-02T03:04:05.000Z")
      }
    };
    MigrationJob.findOne.mockResolvedValue(completedJob);
    MigrationJob.findOneAndUpdate.mockResolvedValue(savedJob);

    const result = await createMigrationService().validate(OWNER_ID, JOB_ID);

    expect(MigrationJob.findOne).toHaveBeenCalledWith({ _id: JOB_ID, owner: OWNER_ID });
    expect(MigrationJob.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: job._id, owner: OWNER_ID, status: "completed" },
      {
        $set: {
          validation: expect.objectContaining({
            sourceRecordCount: 250,
            targetRecordCount: 236,
            successRate: 94.4,
            status: "failed",
            validatedAt: expect.any(Date)
          })
        }
      },
      { new: true, runValidators: true }
    );
    expect(result).toMatchObject({
      jobId: JOB_ID,
      projectId: PROJECT_ID,
      sourceRecordCount: 250,
      targetRecordCount: 236,
      successRate: 94.4,
      status: "failed"
    });
  });

  test("rejects validation before the job is terminal and missing jobs", async () => {
    MigrationJob.findOne.mockResolvedValueOnce({ ...job, status: "running" });
    const service = createMigrationService();

    await expect(service.validate(OWNER_ID, JOB_ID)).rejects.toMatchObject({ statusCode: 409 });

    MigrationJob.findOne.mockResolvedValueOnce(null);
    await expect(service.getLogs(OWNER_ID, JOB_ID)).rejects.toMatchObject({ statusCode: 404 });
    expect(MigrationLog.find).not.toHaveBeenCalled();
  });

  test("does not start jobs for projects outside the authenticated user's ownership", async () => {
    MigrationProject.findOne.mockResolvedValue(null);
    const service = createMigrationService({ schedule: jest.fn() });

    await expect(service.start(OWNER_ID, PROJECT_ID)).rejects.toBeInstanceOf(AppError);
    expect(MigrationJob.create).not.toHaveBeenCalled();
  });
});

describe("simulated migration routes", () => {
  const owner = {
    _id: OWNER_ID,
    displayName: "Owner",
    email: "owner@example.com"
  };
  const app = createApp({ clientUrl: "http://localhost:5173", jwtSecret: JWT_SECRET });

  beforeEach(() => {
    User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(owner) });
  });

  test("rejects out-of-range simulation input and protects routes", async () => {
    await request(app)
      .post(`/api/projects/${PROJECT_ID}/migrations`)
      .send({ recordCount: 10001, batchSize: 1001 })
      .expect(401);

    await request(app)
      .post(`/api/projects/${PROJECT_ID}/migrations`)
      .set("Authorization", `Bearer ${token}`)
      .send({ recordCount: 10001, batchSize: 1001 })
      .expect(400);

    expect(MigrationProject.findOne).not.toHaveBeenCalled();
    expect(MigrationJob.create).not.toHaveBeenCalled();
  });

  test("accepts bounded job input and returns pending status", async () => {
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.create.mockResolvedValue(job);

    const response = await request(app)
      .post(`/api/projects/${PROJECT_ID}/migrations`)
      .set("Authorization", `Bearer ${token}`)
      .send({ recordCount: 250, batchSize: 100 })
      .expect(202);

    expect(response.body.data.job).toMatchObject({
      projectId: PROJECT_ID,
      status: "pending",
      recordCount: 250,
      batchSize: 100
    });
  });

  test("masks unexpected job creation errors from API responses", async () => {
    const consoleError = jest.spyOn(console, "error").mockImplementation(() => {});
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.create.mockRejectedValue(new Error("secret database connection detail"));

    try {
      const response = await request(app)
        .post(`/api/projects/${PROJECT_ID}/migrations`)
        .set("Authorization", `Bearer ${token}`)
        .send({ recordCount: 100, batchSize: 10 })
        .expect(500);

      expect(response.body).toEqual({
        success: false,
        statusCode: 500,
        message: "Internal server error"
      });
    } finally {
      consoleError.mockRestore();
    }
  });

  test("validates log, history, and validation endpoints and requires authentication", async () => {
    await request(app)
      .get(`/api/migrations/${JOB_ID}/logs`)
      .expect(401);

    await request(app)
      .get("/api/migrations/not-a-job-id/logs")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);

    await request(app)
      .get("/api/migrations/history?limit=101")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);

    await request(app)
      .get("/api/migrations/not-a-job-id/validation")
      .set("Authorization", `Bearer ${token}`)
      .expect(400);

    expect(MigrationJob.findOne).not.toHaveBeenCalled();
  });

  test("serves persisted logs through an owner-scoped paginated endpoint", async () => {
    MigrationJob.findOne.mockResolvedValue(job);
    MigrationLog.countDocuments.mockResolvedValue(1);
    MigrationLog.find.mockReturnValue(createQuery([{
      batchNumber: 1,
      firstRecord: 1,
      lastRecord: 100,
      processedRecords: 100,
      successfulRecords: 95,
      failedRecords: 5,
      message: "simulated",
      createdAt: job.createdAt
    }]));

    const response = await request(app)
      .get(`/api/migrations/${JOB_ID}/logs?page=1&limit=5`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(MigrationLog.find).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: job.project,
      job: job._id
    });
    expect(response.body.data.logs).toHaveLength(1);
    expect(response.body.data.pagination).toMatchObject({
      page: 1,
      pageSize: 5,
      totalRecords: 1,
      totalPages: 1
    });
  });

  test("serves filtered project history with owner-scoped queries", async () => {
    MigrationProject.findOne.mockResolvedValue(project);
    MigrationJob.countDocuments.mockResolvedValue(1);
    MigrationJob.find.mockReturnValue(createQuery([job]));

    const response = await request(app)
      .get(`/api/projects/${PROJECT_ID}/migrations/history?status=pending&page=1&limit=5`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(MigrationJob.find).toHaveBeenCalledWith({
      owner: OWNER_ID,
      project: PROJECT_ID,
      status: "pending"
    });
    expect(response.body.data.jobs).toHaveLength(1);
  });

  test("persists and serves a terminal job validation report", async () => {
    const completedJob = {
      ...job,
      status: "completed",
      recordCount: 250,
      successfulRecords: 250,
      failedRecords: 0
    };
    const validatedJob = {
      ...completedJob,
      validation: {
        sourceRecordCount: 250,
        targetRecordCount: 250,
        successRate: 100,
        status: "passed",
        validatedAt: new Date("2026-01-02T03:04:05.000Z")
      }
    };
    MigrationJob.findOne.mockResolvedValue(completedJob);
    MigrationJob.findOneAndUpdate.mockResolvedValue(validatedJob);

    const response = await request(app)
      .get(`/api/migrations/${JOB_ID}/validation`)
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(MigrationJob.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: job._id, owner: OWNER_ID, status: "completed" },
      {
        $set: {
          validation: expect.objectContaining({
            sourceRecordCount: 250,
            targetRecordCount: 250,
            successRate: 100,
            status: "passed"
          })
        }
      },
      { new: true, runValidators: true }
    );
    expect(response.body.data.validation).toMatchObject({
      sourceRecordCount: 250,
      targetRecordCount: 250,
      successRate: 100,
      status: "passed"
    });
  });
});
