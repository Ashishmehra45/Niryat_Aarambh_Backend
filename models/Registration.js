const mongoose = require("mongoose");

const registrationSchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, trim: true, lowercase: true },
    mobile: { type: String, required: true, trim: true },
    city: { type: String, trim: true, default: "" },
    selectedPackage: { type: String, required: true },
    experience: { type: String, default: "Beginner" },
    background: { type: String, trim: true, default: "" },
    message: { type: String, trim: true, default: "" },
    status: {
      type: String,
      enum: ["Pending", "Contacted", "Enrolled"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("NiryatRegistration", registrationSchema);