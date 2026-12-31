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
    let { maliciousProb, riskScore, verdict } = await predictUrlRisk(vector, features);

    // Check if this normalized domain has been reported by the community
    const normalizedDomain = domain.replace(/^www\./i, "").toLowerCase();
    const matchingReport = await CommunityReport.findOne({
      domain: normalizedDomain,
      status: { $ne: "rejected" },
    }).lean();

    if (matchingReport) {
      if (matchingReport.status === "verified" || matchingReport.upvotes >= 3) {
        riskScore = Math.max(riskScore, 80);
        verdict = "Phishing / Malicious";
        triggeredFlags.unshift(
          `Verified community threat (${matchingReport.upvotes} reports, reported by ${matchingReport.reporterName}): "${matchingReport.reason}"`
        );
      } else {
        riskScore = Math.max(riskScore, 55);
        if (verdict === "Safe") verdict = "Suspicious";
        triggeredFlags.unshift(
          `Pending community report by ${matchingReport.reporterName}: "${matchingReport.reason}"`
        );
      }
    }

    const scan = await Scan.create({
      userId: req.user ? req.user.id : null,
      url: cleanUrl,
      domain: normalizedDomain,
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