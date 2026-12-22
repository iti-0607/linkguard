const express = require("express");
const Scan = require("../models/Scan");
const CommunityReport = require("../models/CommunityReport");
const { extractFeatures } = require("../utils/featureExtractor");
const { predictUrlRisk } = require("../utils/modelLoader");
const { requireAuth, optionalAuth } = require("../middleware/auth");

const router = express.Router();

// POST /api/scan — Public or logged-in URL scan
router.post("/", optionalAuth, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== "string" || !url.trim()) {
      return res.status(400).json({ error: "Please provide a valid URL string" });
    }

    const cleanUrl = url.trim();
    const { domain, features, vector, triggeredFlags } = extractFeatures(cleanUrl);
    const { maliciousProb, riskScore, verdict } = await predictUrlRisk(vector, features);

    const CommunityReport = require("../models/CommunityReport");

const matchingReport = await CommunityReport.findOne({
  url: { $regex: new RegExp(domain.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i") },
});

if (matchingReport) {
  riskScore = Math.max(riskScore, 80);
  verdict = "Phishing / Malicious";
  triggeredFlags.unshift(
    `Flagged by community (${matchingReport.reporterName || "user"}): "${matchingReport.reason}"`
  );
}

    // Check if this URL/domain was reported by the community
    const communityHit = await CommunityReport.findOne({
      $or: [{ url: cleanUrl }, { domain }],
    });

    if (communityHit) {
      triggeredFlags.unshift(`Previously reported by community (${communityHit.upvotes} upvotes)`);
    }

    const scan = await Scan.create({
      userId: req.user ? req.user.id : null,
      url: cleanUrl,
      domain,
      verdict,
      riskScore,
      maliciousProb,
      features,
      triggeredFlags,
    });

    res.status(201).json(scan);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GET /api/scan/history — Logged-in user's scan history
router.get("/history", requireAuth, async (req, res) => {
  try {
    const scans = await Scan.find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .limit(50);
    res.json(scans);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;