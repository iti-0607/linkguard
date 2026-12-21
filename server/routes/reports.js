const express = require("express");
const CommunityReport = require("../models/CommunityReport");
const { extractFeatures } = require("../utils/featureExtractor");
const { optionalAuth } = require("../middleware/auth");

const router = express.Router();

// GET /api/reports — List recent community reports
router.get("/", async (req, res) => {
  try {
    const reports = await CommunityReport.find()
      .sort({ upvotes: -1, createdAt: -1 })
      .limit(50);
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports — Submit a suspicious link
router.post("/", optionalAuth, async (req, res) => {
  try {
    const { url, reason } = req.body;
    if (!url || !reason) {
      return res.status(400).json({ error: "URL and reason are required" });
    }

    const cleanUrl = url.trim();
    const { domain } = extractFeatures(cleanUrl);

    const existing = await CommunityReport.findOne({ url: cleanUrl });
    if (existing) {
      existing.upvotes += 1;
      await existing.save();
      return res.json(existing);
    }

    const report = await CommunityReport.create({
      url: cleanUrl,
      domain,
      reportedBy: req.user ? req.user.id : null,
      reason: reason.trim(),
    });

    res.status(201).json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/reports/:id/upvote — Upvote a report
router.patch("/:id/upvote", async (req, res) => {
  try {
    const report = await CommunityReport.findByIdAndUpdate(
      req.params.id,
      { $inc: { upvotes: 1 } },
      { new: true }
    );
    if (!report) return res.status(404).json({ error: "Report not found" });
    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;