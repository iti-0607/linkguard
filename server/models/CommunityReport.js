const mongoose = require("mongoose");

const communityReportSchema = new mongoose.Schema(
  {
    url: { type: String, required: true, trim: true },
    domain: { type: String, default: "" },
    reportedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reason: { type: String, required: true, trim: true },
    status: { type: String, enum: ["pending", "verified"], default: "pending" },
    upvotes: { type: Number, default: 1 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("CommunityReport", communityReportSchema);