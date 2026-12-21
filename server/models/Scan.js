const mongoose = require("mongoose");

const scanSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    url: { type: String, required: true, trim: true },
    domain: { type: String, default: "" },
    verdict: {
      type: String,
      enum: ["Safe", "Suspicious", "Phishing / Malicious"],
      required: true,
    },
    riskScore: { type: Number, required: true, min: 0, max: 100 },
    maliciousProb: { type: Number, required: true },
    features: { type: Object, required: true },
    triggeredFlags: { type: [String], default: [] },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Scan", scanSchema);