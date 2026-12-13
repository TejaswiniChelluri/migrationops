const MigrationProject = require("../models/MigrationProject");
const AppError = require("../utils/AppError");

const PROJECT_FIELDS = ["name", "description", "sourceLabel", "targetLabel"];

const pickProjectFields = (input) => Object.fromEntries(
  PROJECT_FIELDS
    .filter((field) => input[field] !== undefined)
    .map((field) => [field, input[field]])
);

const projectNotFound = () => new AppError("Project not found", 404);

const createProjectService = () => ({
  async create(ownerId, input) {
    const project = await MigrationProject.create({
      owner: ownerId,
      ...pickProjectFields(input)
    });

    return project;
  },

  async list(ownerId) {
    return MigrationProject.find({ owner: ownerId }).sort({ updatedAt: -1 });
  },

  async get(ownerId, projectId) {
    const project = await MigrationProject.findOne({ _id: projectId, owner: ownerId });

    if (!project) {
      throw projectNotFound();
    }

    return project;
  },

  async update(ownerId, projectId, input) {
    const fields = pickProjectFields(input);

    if (Object.keys(fields).length === 0) {
      throw new AppError("At least one project field is required", 400);
    }

    const project = await MigrationProject.findOneAndUpdate(
      { _id: projectId, owner: ownerId },
      { $set: fields },
      { new: true, runValidators: true }
    );

    if (!project) {
      throw projectNotFound();
    }

    return project;
  },

  async remove(ownerId, projectId) {
    const result = await MigrationProject.deleteOne({ _id: projectId, owner: ownerId });

    if (result.deletedCount !== 1) {
      throw projectNotFound();
    }
  }
});

module.exports = createProjectService;
