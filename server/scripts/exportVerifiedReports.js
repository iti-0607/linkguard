require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const CommunityReport = require("../models/CommunityReport");

async function exportVerified() {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    const reports = await CommunityReport.find({ status: "verified" })
      .select("url domain reportType upvotes createdAt -_id")
      .lean();

    if (reports.length === 0) {
      console.log("No verified reports found to export.");
      process.exit(0);
    }

    const header = "url,label,report_type,upvotes,verified_at\n";
    const rows = reports.map((r) => {
      // 1 = malicious/unsafe, 0 = benign/safe
      const label = r.reportType === "safe" ? 0 : 1;
      const safeUrl = `"${String(r.url).replace(/"/g, '""')}"`;
      return `${safeUrl},${label},${r.reportType || "unsafe"},${r.upvotes || 1},${r.createdAt.toISOString()}`;
    });

    const outDir = path.join(__dirname, "..", "exports");
    fs.mkdirSync(outDir, { recursive: true });
    const outPath = path.join(outDir, "verified_reports.csv");

    fs.writeFileSync(outPath, header + rows.join("\n"), "utf8");
    console.log(`Exported ${reports.length} verified reports to ${outPath}`);
  } catch (err) {
    console.error("Export failed:", err.message);
  } finally {
    await mongoose.disconnect();
  }
}

exportVerified();