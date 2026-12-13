const createMigrationController = (migrationService) => ({
  start: async (req, res) => {
    const job = await migrationService.start(
      req.user._id,
      req.params.projectId,
      req.body ?? {}
    );
    res.status(202).json({ success: true, data: { job } });
  },

  listForProject: async (req, res) => {
    const jobs = await migrationService.listForProject(req.user._id, req.params.projectId);
    res.status(200).json({ success: true, data: { jobs } });
  },

  get: async (req, res) => {
    const job = await migrationService.get(req.user._id, req.params.jobId);
    res.status(200).json({ success: true, data: { job } });
  },

  getLogs: async (req, res) => {
    const result = await migrationService.getLogs(
      req.user._id,
      req.params.jobId,
      req.query
    );
    res.status(200).json({ success: true, data: result });
  },

  getHistory: async (req, res) => {
    const result = await migrationService.getHistory(req.user._id, req.query);
    res.status(200).json({ success: true, data: result });
  },

  getProjectHistory: async (req, res) => {
    const result = await migrationService.getProjectHistory(
      req.user._id,
      req.params.projectId,
      req.query
    );
    res.status(200).json({ success: true, data: result });
  },

  validate: async (req, res) => {
    const validation = await migrationService.validate(req.user._id, req.params.jobId);
    res.status(200).json({ success: true, data: { validation } });
  }
});

module.exports = createMigrationController;
