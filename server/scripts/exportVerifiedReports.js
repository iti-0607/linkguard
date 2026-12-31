require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");
const CommunityReport = require("../models/CommunityReport");

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  const verified = await CommunityReport.find({ status: "verified" }).lean();
  const rows = ["url,type"];
  for (const r of verified) {
    const cleanUrl = r.url.replace(/"/g, '""');
    rows.push(`"${cleanUrl}",phishing`);
  }

  const outPath = path.join(__dirname, "../../ml/verified_community.csv");
  fs.writeFileSync(outPath, rows.join("\n"), "utf8");
  console.log(`Exported ${verified.length} verified reports to ${outPath}`);

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});