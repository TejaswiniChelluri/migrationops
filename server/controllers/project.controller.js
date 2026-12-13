const createProjectController = (projectService) => ({
  create: async (req, res) => {
    const project = await projectService.create(req.user._id, req.body);
    res.status(201).json({ success: true, data: { project } });
  },

  list: async (req, res) => {
    const projects = await projectService.list(req.user._id);
    res.status(200).json({ success: true, data: { projects } });
  },

  get: async (req, res) => {
    const project = await projectService.get(req.user._id, req.params.projectId);
    res.status(200).json({ success: true, data: { project } });
  },

  update: async (req, res) => {
    const project = await projectService.update(
      req.user._id,
      req.params.projectId,
      req.body
    );
    res.status(200).json({ success: true, data: { project } });
  },

  remove: async (req, res) => {
    await projectService.remove(req.user._id, req.params.projectId);
    res.status(204).end();
  }
});

module.exports = createProjectController;
