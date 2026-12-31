const mongoose = require("mongoose");

const communityReportSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    domain: { type: String, required: true, lowercase: true, trim: true, index: true },
    reason: { type: String, required: true, trim: true },
    reportType: {
      type: String,
      enum: ["unsafe", "safe"],
      default: "unsafe",
    },
    externalCheck: {
      type: String,
      enum: ["flagged", "clean", "unchecked"],
      default: "unchecked",
    },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reporterName: { type: String, required: true },
    upvotes: { type: Number, default: 1 },
    upvotedBy: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    status: {
      type: String,
      enum: ["pending", "verified", "rejected"],
      default: "pending",
      index: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CommunityReport", communityReportSchema);