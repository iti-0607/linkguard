require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");

const { loadModel } = require("./utils/modelLoader");
const authRoutes = require("./routes/auth");
const scanRoutes = require("./routes/scan");
const reportRoutes = require("./routes/reports");

const app = express();
app.use(cors());
app.use(express.json());

app.get("/api/health", (req, res) => {
  res.json({ status: "ok", service: "LinkGuard API" });
});

app.use("/api/auth", authRoutes);
app.use("/api/scan", scanRoutes);
app.use("/api/reports", reportRoutes);

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await loadModel(); // preload ONNX model once at startup
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB");
    app.listen(PORT, () => console.log(`LinkGuard server running on port ${PORT}`));
  } catch (err) {
    console.error("Startup error:", err.message);
    process.exit(1);
  }
}

start();