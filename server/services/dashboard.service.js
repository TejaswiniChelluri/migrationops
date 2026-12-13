const MigrationJob = require("../models/MigrationJob");
const MigrationProject = require("../models/MigrationProject");

const RECENT_ACTIVITY_LIMIT = 10;

const createDashboardService = () => ({
  async getMetrics(ownerId) {
    const ownerFilter = { owner: ownerId };
    const [totalProjects, totalMigrationJobs, successfulMigrations, failedMigrations, jobs] =
      await Promise.all([
        MigrationProject.countDocuments(ownerFilter),
        MigrationJob.countDocuments(ownerFilter),
        MigrationJob.countDocuments({ ...ownerFilter, status: "completed" }),
        MigrationJob.countDocuments({ ...ownerFilter, status: "failed" }),
        MigrationJob.find(ownerFilter)
          .sort({ createdAt: -1 })
          .limit(RECENT_ACTIVITY_LIMIT)
          .select("project projectName status recordCount processedRecords createdAt startedAt completedAt")
      ]);

    const recentActivity = jobs.map((job) => ({
      jobId: job._id.toString(),
      projectId: job.project.toString(),
      projectName: job.projectName,
      status: job.status,
      recordCount: job.recordCount,
      processedRecords: job.processedRecords,
      createdAt: job.createdAt,
      startedAt: job.startedAt,
      completedAt: job.completedAt
    }));

    return {
      totalProjects,
      totalMigrationJobs,
      successfulMigrations,
      failedMigrations,
      recentActivity
    };
  }
});

module.exports = createDashboardService;
