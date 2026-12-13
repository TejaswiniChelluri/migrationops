const mongoose = require("mongoose");

const hidePasswordHash = (_document, returned) => {
  delete returned.passwordHash;
  delete returned.__v;
  return returned;
};

const userSchema = new mongoose.Schema({
  displayName: {
    type: String,
    required: true,
    trim: true,
    maxlength: 80
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
    maxlength: 254,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Email must be valid"]
  },
  passwordHash: {
    type: String,
    required: true,
    select: false,
    match: [/^\$2[aby]\$(0[4-9]|[12]\d|3[01])\$[./A-Za-z0-9]{53}$/, "Password must be hashed"]
  }
}, {
  timestamps: true,
  toJSON: {
    transform: hidePasswordHash
  },
  toObject: {
    transform: hidePasswordHash
  }
});

module.exports = mongoose.model("User", userSchema);
