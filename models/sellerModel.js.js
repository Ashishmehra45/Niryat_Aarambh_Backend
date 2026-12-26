const mongoose = require("mongoose");

const sellerSchema = new mongoose.Schema(
  {
    // LOGIN CREDENTIALS
    businessPhone: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
    },
    password: {
      type: String,
      minlength: [6, "Password must be at least 6 characters long"],
    },

    // EMAIL OTP VERIFICATION (SendGrid)
    emailOtp: {
      type: String,
      default: null,
    },
    emailOtpExpiry: {
      type: Date,
      default: null,
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },

    // USER CONNECTION
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      unique: true,
      sparse: true,
    },

    // BUSINESS DETAILS
    businessName: {
      type: String,
      trim: true,
    },
    ownerName: {
      type: String,
      trim: true,
    },
    businessEmail: {
      type: String,
      required: [true, "Business email is required"],
      trim: true,
      lowercase: true,
      unique: true,
    },
    country: {
      type: String,
    },
    state: {
      type: String,
    },
    city: {
      type: String,
    },
    address: {
      type: String,
    },
    companyDescription: {
      type: String,
    },
    gstNumber: {
      type: String,
      trim: true,
    },
    exportLicense: {
      type: String,
      trim: true,
    },
    website: {
      type: String,
      trim: true,
    },

    // IMAGES
    profileImage: {
      type: String,
    },
    coverImage: {
      type: String,
    },

    // EXPORT READINESS CHECKLIST & SCORES
    exportChecklists: {
      type: Object,
      default: {},
    },
    compatibilityScores: {
      australia: { type: Number, default: 0 },
      usa: { type: Number, default: 0 },
      europe: { type: Number, default: 0 },
      asia: { type: Number, default: 0 },
    },

    // PLAN DETAILS
    currentPlan: {
      type: String,
      enum: ["Free", "Basic", "Premium"],
      default: "Free",
    },

    // VERIFIED BADGE
    verifiedBadge: {
      type: Boolean,
      default: false,
    },

    // SEARCH PRIORITY
    searchPriority: {
      type: Number,
      default: 1,
    },

    // ACCOUNT STATUS
    isBlocked: {
      type: Boolean,
      default: false,
    },

    // SUBSCRIPTION STATUS
    subscriptionStatus: {
      type: String,
      enum: ["active", "expired", "cancelled"],
      default: "active",
    },
  },
  {
    timestamps: true,
  }
);

const Seller = mongoose.model("Seller", sellerSchema);

module.exports = Seller;