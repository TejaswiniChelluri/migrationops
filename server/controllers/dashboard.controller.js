const createDashboardController = (dashboardService) => ({
  getMetrics: async (req, res) => {
    const metrics = await dashboardService.getMetrics(req.user._id);
    res.status(200).json({ success: true, data: metrics });
  }
});

module.exports = createDashboardController;
