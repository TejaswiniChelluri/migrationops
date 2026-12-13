const getHealth = (req, res) => {
  res.status(200).json({
    success: true,
    message: "MigrationOps API is running"
  });
};

module.exports = { getHealth };
