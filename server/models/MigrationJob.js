const mongoose = require("mongoose");

const DEFAULT_RECORD_COUNT = 1000;
const DEFAULT_BATCH_SIZE = 100;
const MAX_RECORD_COUNT = 10000;
const MAX_BATCH_SIZE = 1000;

const validationSchema = new mongoose.Schema({
  sourceRecordCount: {
    type: Number,
    required: true,
    min: 0
  },
  targetRecordCount: {
    type: Number,
    required: true,
    min: 0
  },
  successRate: {
    type: Number,
    required: true,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ["passed", "failed"],
    required: true
  },
  validatedAt: {
    type: Date,
    required: true
  }
}, { _id: false });

const integerValidator = {
  validator: Number.isInteger,
  message: "{PATH} must be an integer"
};

const migrationJobSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  project: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "MigrationProject",
    required: true,
    index: true
  },
  projectName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 120
  },
  status: {
    type: String,
    enum: ["pending", "running", "completed", "failed", "interrupted"],
    default: "pending",
    index: true
  },
  active: {
    type: Boolean,
    default: false,
    select: false
  },
  recordCount: {
    type: Number,
    required: true,
    default: DEFAULT_RECORD_COUNT,
    min: 1,
    max: MAX_RECORD_COUNT,
    validate: integerValidator
  },
  batchSize: {
    type: Number,
    required: true,
    default: DEFAULT_BATCH_SIZE,
    min: 1,
    max: MAX_BATCH_SIZE,
    validate: integerValidator
  },
  processedRecords: {
    type: Number,
    default: 0,
    min: 0,
    validate: integerValidator
  },
  successfulRecords: {
    type: Number,
    default: 0,
    min: 0,
    validate: integerValidator
  },
  failedRecords: {
    type: Number,
    default: 0,
    min: 0,
    validate: integerValidator
  },
  progressPercent: {
    type: Number,
    default: 0,
    min: 0,
    max: 100
  },
  startedAt: Date,
  completedAt: Date,
  errorMessage: {
    type: String,
    maxlength: 200
  },
  validation: validationSchema
}, {
  timestamps: true
});

migrationJobSchema.index({ owner: 1, createdAt: -1 });
migrationJobSchema.index({ owner: 1, status: 1 });
migrationJobSchema.index(
  { project: 1 },
  {
    unique: true,
    partialFilterExpression: { active: true },
    name: "one_active_migration_per_project"
  }
);

migrationJobSchema.statics.limits = Object.freeze({
  defaultRecordCount: DEFAULT_RECORD_COUNT,
  defaultBatchSize: DEFAULT_BATCH_SIZE,
  maxRecordCount: MAX_RECORD_COUNT,
  maxBatchSize: MAX_BATCH_SIZE
});

module.exports = mongoose.model("MigrationJob", migrationJobSchema);
