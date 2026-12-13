const mongoose = require("mongoose");

const migrationProjectSchema = new mongoose.Schema({
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true
  },
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
    maxlength: 120
  },
  description: {
    type: String,
    trim: true,
    maxlength: 1000,
    default: ""
  },
  sourceLabel: {
    type: String,
    trim: true,
    maxlength: 100,
    default: "Source"
  },
  targetLabel: {
    type: String,
    trim: true,
    maxlength: 100,
    default: "Target"
  }
}, {
  timestamps: true
});

migrationProjectSchema.index({ owner: 1, updatedAt: -1 });

module.exports = mongoose.model("MigrationProject", migrationProjectSchema);
