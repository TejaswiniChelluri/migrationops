const mongoose = require("mongoose");

const connectDB = async (mongoUri = process.env.MONGO_URI) => {
  try {
    await mongoose.connect(mongoUri);

    console.log("MongoDB Atlas connected successfully");
  } catch (error) {
    console.error("MongoDB connection failed:", error.message);
    process.exit(1);
  }
};

module.exports = connectDB;