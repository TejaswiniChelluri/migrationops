const mongoose = require("mongoose");

const migrationLogSchema = new mongoose.Schema({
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
  job: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "MigrationJob",
    required: true,
    index: true
  },
  batchNumber: {
    type: Number,
    required: true,
    min: 1
  },
  firstRecord: {
    type: Number,
    required: true,
    min: 1
  },
  lastRecord: {
    type: Number,
    required: true,
    min: 1
  },
  processedRecords: {
    type: Number,
    required: true,
    min: 1
  },
  successfulRecords: {
    type: Number,
    required: true,
    min: 0
  },
  failedRecords: {
    type: Number,
    required: true,
    min: 0
  },
  message: {
    type: String,
    required: true,
    maxlength: 200
  },
  createdAt: {
    type: Date,
    default: Date.now,
    immutable: true
  }
});

migrationLogSchema.index({ job: 1, batchNumber: 1 }, { unique: true });

module.exports = mongoose.model("MigrationLog", migrationLogSchema);
