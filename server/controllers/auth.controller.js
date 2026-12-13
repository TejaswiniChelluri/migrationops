const createAuthController = (authService) => ({
  register: async (req, res) => {
    const session = await authService.register(req.body);
    res.status(201).json({ success: true, data: session });
  },

  login: async (req, res) => {
    const session = await authService.login(req.body);
    res.status(200).json({ success: true, data: session });
  },

  me: (req, res) => {
    res.status(200).json({
      success: true,
      data: {
        user: {
          id: req.user._id.toString(),
          displayName: req.user.displayName,
          email: req.user.email
        }
      }
    });
  }
});

module.exports = createAuthController;
