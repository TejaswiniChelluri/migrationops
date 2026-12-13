const MigrationJob = require("../models/MigrationJob");

const validJob = {
  owner: "507f1f77bcf86cd799439011",
  project: "507f191e810c19729de860ea",
  projectName: "Example project"
};

describe("MigrationJob model", () => {
  test("provides the approved defaults and exposes simulation limits", async () => {
    const job = new MigrationJob(validJob);

    expect(job.recordCount).toBe(1000);
    expect(job.batchSize).toBe(100);
    expect(job.status).toBe("pending");
    expect(job.processedRecords).toBe(0);
    expect(job.successfulRecords).toBe(0);
    expect(job.failedRecords).toBe(0);
    expect(MigrationJob.limits).toEqual({
      defaultRecordCount: 1000,
      defaultBatchSize: 100,
      maxRecordCount: 10000,
      maxBatchSize: 1000
    });
    await expect(job.validate()).resolves.toBeUndefined();
  });

  test("rejects values above record and batch caps", async () => {
    const job = new MigrationJob({
      ...validJob,
      recordCount: 10001,
      batchSize: 1001
    });

    await expect(job.validate()).rejects.toMatchObject({
      errors: {
        recordCount: expect.any(Object),
        batchSize: expect.any(Object)
      }
    });
  });
});
