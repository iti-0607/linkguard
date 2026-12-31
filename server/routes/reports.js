const express = require("express");
const CommunityReport = require("../models/CommunityReport");
const User = require("../models/User");
const { requireAuth, requireAdmin } = require("../middleware/auth");
const { checkGoogleSafeBrowsing } = require("../utils/verifyExternal");

const router = express.Router();

function extractDomain(rawUrl) {
  const withScheme = /^https?:\/\//i.test(rawUrl) ? rawUrl : `http://${rawUrl}`;
  const parsed = new URL(withScheme);
  return parsed.hostname.replace(/^www\./i, "").toLowerCase();
}

// GET /api/reports — List recent community reports
router.get("/", async (req, res) => {
  try {
    const reports = await CommunityReport.find({ status: { $ne: "rejected" } })
      .sort({ status: -1, upvotes: -1, createdAt: -1 })
      .limit(50)
      .lean();
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports — Submit a suspicious link (auto-checked via Safe Browsing)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { url, reason } = req.body;
    if (!url || !reason) {
      return res.status(400).json({ error: "URL and reason are required" });
    }

    let domain;
    try {
      domain = extractDomain(url.trim());
    } catch {
      return res.status(400).json({ error: "Please enter a valid URL" });
    }

    const user = await User.findById(req.user.id).select("name");
    if (!user) return res.status(404).json({ error: "User not found" });

    // If domain is already reported, treat as an atomic upvote instead of duplicating
    const existing = await CommunityReport.findOne({
      domain,
      status: { $ne: "rejected" },
    }).lean();
    if (existing) {
      const updated = await CommunityReport.findOneAndUpdate(
        { _id: existing._id, upvotedBy: { $ne: user._id } },
        { $inc: { upvotes: 1 }, $addToSet: { upvotedBy: user._id } },
        { new: true }
      );
      return res.status(200).json(updated || existing);
    }

    // Check against Google Safe Browsing API
    const check = await checkGoogleSafeBrowsing(url.trim());
    const initialStatus = check.verified ? "verified" : "pending";

    const report = await CommunityReport.create({
      url: url.trim(),
      domain,
      reason: reason.trim(),
      reportedBy: user._id,
      reporterName: user.name,
      upvotes: 1,
      upvotedBy: [user._id],
      status: initialStatus,
    });

    res.status(201).json(report);
  } catch (err) {
    res.status(500).json({ error: "Failed to submit report" });
  }
});

// PATCH /api/reports/:id/upvote — 1 atomic upvote per logged-in user
router.patch("/:id/upvote", requireAuth, async (req, res) => {
  try {
    const report = await CommunityReport.findById(req.params.id).lean();
    if (!report) return res.status(404).json({ error: "Report not found" });

    const alreadyVoted = (report.upvotedBy || []).some(
      (id) => id.toString() === req.user.id
    );
    if (alreadyVoted) {
      return res.status(400).json({ error: "You have already upvoted this report" });
    }

    const updated = await CommunityReport.findByIdAndUpdate(
      req.params.id,
      {
        $inc: { upvotes: 1 },
        $addToSet: { upvotedBy: req.user.id },
      },
      { new: true }
    );

    res.json(updated);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// PATCH /api/reports/:id/status — Admin only: manually verify or reject a report
router.patch("/:id/status", requireAuth, requireAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!["pending", "verified", "rejected"].includes(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const report = await CommunityReport.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );
    if (!report) return res.status(404).json({ error: "Report not found" });

    res.json(report);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;