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

// GET /api/reports — List recent community reports (public)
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

// GET /api/reports/admin — List ALL reports for admin review (highest votes first)
router.get("/admin", requireAuth, requireAdmin, async (req, res) => {
  try {
    const reports = await CommunityReport.find()
      .sort({ status: 1, upvotes: -1, createdAt: -1 })
      .lean();
    res.json(reports);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/reports — Submit a safe/unsafe link (auto-checked via Safe Browsing)
router.post("/", requireAuth, async (req, res) => {
  try {
    const { url, reason, reportType = "unsafe" } = req.body;
    if (!url || !reason) {
      return res.status(400).json({ error: "URL and reason are required" });
    }

    const normalizedType = reportType === "safe" ? "safe" : "unsafe";

    let domain;
    try {
      domain = extractDomain(url.trim());
    } catch {
      return res.status(400).json({ error: "Please enter a valid URL" });
    }

    const user = await User.findById(req.user.id).select("name");
    if (!user) return res.status(404).json({ error: "User not found" });

    // If same domain + same claim already exists, treat as an atomic upvote
    const existing = await CommunityReport.findOne({
      domain,
      reportType: normalizedType,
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
    const externalCheck = check.verified ? "flagged" : "clean";

    let initialStatus = "pending";
    if (normalizedType === "unsafe" && check.verified) {
      // User said unsafe, Safe Browsing agrees -> verify
      initialStatus = "verified";
    } else if (normalizedType === "safe" && check.verified) {
      // User said safe, Safe Browsing says malicious -> reject
      initialStatus = "rejected";
    }

    const report = await CommunityReport.create({
      url: url.trim(),
      domain,
      reason: reason.trim(),
      reportType: normalizedType,
      externalCheck,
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