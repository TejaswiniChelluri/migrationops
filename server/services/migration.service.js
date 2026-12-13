const MigrationJob = require("../models/MigrationJob");
const MigrationLog = require("../models/MigrationLog");
const MigrationProject = require("../models/MigrationProject");
const AppError = require("../utils/AppError");

const FAILURE_MESSAGE = "Simulation could not complete";
const NOT_FOUND_MESSAGE = "Migration job not found";
const DEFAULT_PAGE = 1;
const DEFAULT_PAGE_SIZE = 20;
const YIELD_TO_EVENT_LOOP = () => new Promise((resolve) => setImmediate(resolve));
const TERMINAL_STATUSES = ["completed", "failed", "interrupted"];

const createPagination = (page, pageSize, totalRecords) => ({
  page,
  pageSize,
  totalRecords,
  totalPages: Math.ceil(totalRecords / pageSize)
});

const normalizePagination = (page = DEFAULT_PAGE, limit = DEFAULT_PAGE_SIZE) => {
  const parsedPage = Number(page);
  const parsedLimit = Number(limit);

  if (!Number.isInteger(parsedPage) || parsedPage < 1 || parsedPage > 1000000) {
    throw new AppError("page must be a positive integer", 400);
  }

  if (!Number.isInteger(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
    throw new AppError("limit must be an integer between 1 and 100", 400);
  }

  return { page: parsedPage, limit: parsedLimit };
};

const serializeJob = (job) => ({
  id: job._id.toString(),
  projectId: job.project.toString(),
  projectName: job.projectName,
  status: job.status,
  recordCount: job.recordCount,
  batchSize: job.batchSize,
  processedRecords: job.processedRecords,
  successfulRecords: job.successfulRecords,
  failedRecords: job.failedRecords,
  progressPercent: job.progressPercent,
  startedAt: job.startedAt,
  completedAt: job.completedAt,
  errorMessage: job.errorMessage,
  createdAt: job.createdAt
});

const createMigrationService = ({
  schedule = (callback) => setImmediate(callback),
  yieldToEventLoop = YIELD_TO_EVENT_LOOP
} = {}) => {
  const runJob = async (jobId) => {
    let job;

    try {
      job = await MigrationJob.findOneAndUpdate(
        { _id: jobId, status: "pending", active: true },
        { $set: { status: "running", startedAt: new Date() } },
        { new: true }
      );

      if (!job) {
        return null;
      }

      let processedRecords = 0;
      let successfulRecords = 0;
      let failedRecords = 0;
      let batchNumber = 0;

      while (processedRecords < job.recordCount) {
        const firstRecord = processedRecords + 1;
        const batchRecords = Math.min(job.batchSize, job.recordCount - processedRecords);
        const lastRecord = firstRecord + batchRecords - 1;
        const failedInBatch = Math.floor(lastRecord / 17) - Math.floor((firstRecord - 1) / 17);
        const successfulInBatch = batchRecords - failedInBatch;
        batchNumber += 1;

        await MigrationLog.create({
          owner: job.owner,
          project: job.project,
          job: job._id,
          batchNumber,
          firstRecord,
          lastRecord,
          processedRecords: batchRecords,
          successfulRecords: successfulInBatch,
          failedRecords: failedInBatch,
          message: failedInBatch === 0
            ? "Batch simulated successfully"
            : `${failedInBatch} record(s) failed deterministic simulation checks`
        });

        processedRecords += batchRecords;
        successfulRecords += successfulInBatch;
        failedRecords += failedInBatch;

        const updateResult = await MigrationJob.updateOne(
          { _id: job._id, status: "running", active: true },
          {
            $set: {
              processedRecords,
              successfulRecords,
              failedRecords,
              progressPercent: Math.round((processedRecords / job.recordCount) * 100)
            }
          }
        );

        if (updateResult.matchedCount === 0) {
          throw new Error("Migration job is no longer active");
        }

        if (processedRecords < job.recordCount) {
          await yieldToEventLoop();
        }
      }

      const completedAt = new Date();
      const completionResult = await MigrationJob.updateOne(
        { _id: job._id, status: "running", active: true },
        {
          $set: {
            status: "completed",
            active: false,
            progressPercent: 100,
            completedAt
          }
        }
      );

      if (completionResult.matchedCount === 0) {
        throw new Error("Migration job is no longer active");
      }

      return {
        ...serializeJob(job),
        status: "completed",
        processedRecords,
        successfulRecords,
        failedRecords,
        progressPercent: 100,
        completedAt
      };
    } catch {
      if (job) {
        try {
          await MigrationJob.updateOne(
            { _id: job._id, active: true },
            {
              $set: {
                status: "failed",
                active: false,
                errorMessage: FAILURE_MESSAGE,
                completedAt: new Date()
              }
            }
          );
        } catch {
          console.error("Could not persist migration failure status");
        }
      }

      return null;
    }
  };

  const getOwnedProject = async (ownerId, projectId) => {
    const project = await MigrationProject.findOne({ _id: projectId, owner: ownerId });

    if (!project) {
      throw new AppError("Project not found", 404);
    }

    return project;
  };

  const getOwnedJob = async (ownerId, jobId) => {
    const job = await MigrationJob.findOne({ _id: jobId, owner: ownerId });

    if (!job) {
      throw new AppError(NOT_FOUND_MESSAGE, 404);
    }

    return job;
  };

  const getHistory = async (ownerId, {
    projectId,
    status,
    page = DEFAULT_PAGE,
    limit = DEFAULT_PAGE_SIZE
  } = {}) => {
    ({ page, limit } = normalizePagination(page, limit));

    if (projectId) {
      await getOwnedProject(ownerId, projectId);
    }

    const filter = { owner: ownerId };
    if (projectId) filter.project = projectId;
    if (status) filter.status = status;

    const [totalRecords, jobs] = await Promise.all([
      MigrationJob.countDocuments(filter),
      MigrationJob.find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select("project projectName status recordCount batchSize processedRecords successfulRecords failedRecords progressPercent startedAt completedAt createdAt")
    ]);

    return {
      jobs: jobs.map(serializeJob),
      pagination: createPagination(page, limit, totalRecords)
    };
  };

  return {
    async start(ownerId, projectId, input = {}) {
      input = input ?? {};
      const project = await getOwnedProject(ownerId, projectId);
      const { defaultRecordCount, defaultBatchSize } = MigrationJob.limits;
      let job;

      try {
        job = await MigrationJob.create({
          owner: ownerId,
          project: project._id,
          projectName: project.name,
          recordCount: input.recordCount ?? defaultRecordCount,
          batchSize: input.batchSize ?? defaultBatchSize,
          status: "pending",
          active: true
        });
      } catch (error) {
        if (error.code === 11000) {
          throw new AppError("A migration is already active for this project", 409);
        }

        throw error;
      }

      schedule(() => {
        runJob(job._id).catch(() => {
          console.error("Could not execute migration simulation");
        });
      });

      return serializeJob(job);
    },

    async listForProject(ownerId, projectId) {
      await getOwnedProject(ownerId, projectId);
      const jobs = await MigrationJob.find({ owner: ownerId, project: projectId })
        .sort({ createdAt: -1 });
      return jobs.map(serializeJob);
    },

    async get(ownerId, jobId) {
      return serializeJob(await getOwnedJob(ownerId, jobId));
    },

    async getLogs(ownerId, jobId, { page = DEFAULT_PAGE, limit = DEFAULT_PAGE_SIZE } = {}) {
      ({ page, limit } = normalizePagination(page, limit));
      const job = await getOwnedJob(ownerId, jobId);
      const filter = { owner: ownerId, project: job.project, job: job._id };
      const [totalRecords, logs] = await Promise.all([
        MigrationLog.countDocuments(filter),
        MigrationLog.find(filter)
          .sort({ batchNumber: 1, _id: 1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .select("batchNumber firstRecord lastRecord processedRecords successfulRecords failedRecords message createdAt")
      ]);

      return {
        logs: logs.map((log) => ({
          batchNumber: log.batchNumber,
          firstRecord: log.firstRecord,
          lastRecord: log.lastRecord,
          processedRecords: log.processedRecords,
          successfulRecords: log.successfulRecords,
          failedRecords: log.failedRecords,
          message: log.message,
          createdAt: log.createdAt
        })),
        pagination: createPagination(page, limit, totalRecords)
      };
    },

    async getHistory(ownerId, options) {
      return getHistory(ownerId, options);
    },

    async getProjectHistory(ownerId, projectId, options = {}) {
      return getHistory(ownerId, { ...options, projectId });
    },

    async validate(ownerId, jobId) {
      const job = await getOwnedJob(ownerId, jobId);

      if (!TERMINAL_STATUSES.includes(job.status)) {
        throw new AppError("Migration job must be finished before validation", 409);
      }

      const validatedAt = new Date();
      const sourceRecordCount = job.recordCount;
      const targetRecordCount = job.successfulRecords;
      const successRate = sourceRecordCount === 0
        ? 0
        : Math.round((targetRecordCount / sourceRecordCount) * 10000) / 100;
      const validation = {
        sourceRecordCount,
        targetRecordCount,
        successRate,
        status: job.status === "completed"
          && job.failedRecords === 0
          && sourceRecordCount === targetRecordCount
          ? "passed"
          : "failed",
        validatedAt
      };

      const updatedJob = await MigrationJob.findOneAndUpdate(
        { _id: job._id, owner: ownerId, status: job.status },
        { $set: { validation } },
        { new: true, runValidators: true }
      );

      if (!updatedJob) {
        throw new AppError("Migration job changed during validation; try again", 409);
      }

      const savedValidation = typeof updatedJob.validation.toObject === "function"
        ? updatedJob.validation.toObject()
        : updatedJob.validation;

      return {
        jobId: updatedJob._id.toString(),
        projectId: updatedJob.project.toString(),
        ...savedValidation
      };
    },

    async reconcileInterruptedJobs() {
      return MigrationJob.updateMany(
        { status: { $in: ["pending", "running"] } },
        {
          $set: {
            status: "interrupted",
            active: false,
            errorMessage: "Interrupted by server restart",
            completedAt: new Date()
          }
        }
      );
    },

    runJob
  };
};

module.exports = createMigrationService;
