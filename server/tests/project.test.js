jest.mock("../models/User", () => ({
  findById: jest.fn()
}));

jest.mock("../models/MigrationProject", () => ({
  create: jest.fn(),
  find: jest.fn(),
  findOne: jest.fn(),
  findOneAndUpdate: jest.fn(),
  deleteOne: jest.fn()
}));

const request = require("supertest");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const MigrationProject = require("../models/MigrationProject");
const createApp = require("../app");

const JWT_SECRET = "test-secret-with-more-than-thirty-two-characters";
const OWNER_ID = "507f1f77bcf86cd799439011";
const PROJECT_ID = "507f191e810c19729de860ea";
const owner = {
  _id: OWNER_ID,
  displayName: "Owner",
  email: "owner@example.com"
};
const project = {
  _id: PROJECT_ID,
  owner: OWNER_ID,
  name: "Migration sample",
  description: "",
  sourceLabel: "Source",
  targetLabel: "Target"
};
const token = jwt.sign({ sub: OWNER_ID }, JWT_SECRET);
const app = createApp({ clientUrl: "http://localhost:5173", jwtSecret: JWT_SECRET });

beforeEach(() => {
  jest.clearAllMocks();
  User.findById.mockReturnValue({ select: jest.fn().mockResolvedValue(owner) });
});

describe("owner-scoped projects API", () => {
  test("creates only whitelisted project metadata for the authenticated owner", async () => {
    MigrationProject.create.mockResolvedValue(project);

    await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "Migration sample",
        sourceLabel: "Legacy",
        targetLabel: "New",
        sourceConnectionString: "must-not-be-stored"
      })
      .expect(201);

    expect(MigrationProject.create).toHaveBeenCalledWith({
      owner: OWNER_ID,
      name: "Migration sample",
      sourceLabel: "Legacy",
      targetLabel: "New"
    });
  });

  test("lists projects only for the authenticated owner", async () => {
    MigrationProject.find.mockReturnValue({
      sort: jest.fn().mockResolvedValue([project])
    });

    const response = await request(app)
      .get("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .expect(200);

    expect(MigrationProject.find).toHaveBeenCalledWith({ owner: OWNER_ID });
    expect(response.body.data.projects).toHaveLength(1);
  });

  test("returns 404 for another user's project and includes owner in lookup", async () => {
    MigrationProject.findOne.mockResolvedValue(null);

    await request(app)
      .get(`/api/projects/${PROJECT_ID}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);

    expect(MigrationProject.findOne).toHaveBeenCalledWith({
      _id: PROJECT_ID,
      owner: OWNER_ID
    });
  });

  test("updates and deletes using owner-scoped filters", async () => {
    MigrationProject.findOneAndUpdate.mockResolvedValue(project);
    MigrationProject.deleteOne.mockResolvedValue({ deletedCount: 1 });

    await request(app)
      .patch(`/api/projects/${PROJECT_ID}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Renamed" })
      .expect(200);

    expect(MigrationProject.findOneAndUpdate).toHaveBeenCalledWith(
      { _id: PROJECT_ID, owner: OWNER_ID },
      { $set: { name: "Renamed" } },
      { new: true, runValidators: true }
    );

    await request(app)
      .delete(`/api/projects/${PROJECT_ID}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(204);

    expect(MigrationProject.deleteOne).toHaveBeenCalledWith({
      _id: PROJECT_ID,
      owner: OWNER_ID
    });
  });

  test("returns 404 when deleting another user's project", async () => {
    MigrationProject.deleteOne.mockResolvedValue({ deletedCount: 0 });

    await request(app)
      .delete(`/api/projects/${PROJECT_ID}`)
      .set("Authorization", `Bearer ${token}`)
      .expect(404);
  });

  test("requires authentication and validates project input", async () => {
    await request(app)
      .post("/api/projects")
      .send({ name: "Project" })
      .expect(401);

    await request(app)
      .post("/api/projects")
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "" })
      .expect(400);

    expect(MigrationProject.create).not.toHaveBeenCalled();
  });
});
