const express = require("express");
const CommunityReport = require("../models/CommunityReport");
const User = require("../models/User");
const { requireAuth } = require("../middleware/auth");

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

// POST /api/reports — Submit a suspicious link (logged-in users only)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { url, reason } = req.body;
    if (!url || !reason) {
      return res.status(400).json({ error: "URL and reason are required" });
    }

    const user = await User.findById(req.user.id).select("name");
    if (!user) return res.status(404).json({ error: "User not found" });

    const report = await CommunityReport.create({
      url: url.trim(),
      reason: reason.trim(),
      reportedBy: user._id,
      reporterName: user.name,
    });

    res.status(201).json(report);
  } catch (err) {
    res.status(500).json({ error: "Failed to submit report" });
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