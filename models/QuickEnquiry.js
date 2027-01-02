const mongoose = require("mongoose");

const quickEnquirySchema = new mongoose.Schema(
  {
    fullName: { type: String, required: true, trim: true },
    mobile: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ["Pending", "Contacted"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("NiryatQuickEnquiry", quickEnquirySchema);