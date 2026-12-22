const path = require("path");
const ort = require("onnxruntime-node");

let session = null;

async function loadModel() {
  if (!session) {
    const modelPath = path.join(__dirname, "../ml_models/phishing_model.onnx");
    session = await ort.InferenceSession.create(modelPath);
    console.log("ONNX model loaded:", modelPath);
  }
  return session;
}

async function predictUrlRisk(featureVector, features = {}) {
  const activeSession = await loadModel();
  const inputName = activeSession.inputNames[0];
  const inputTensor = new ort.Tensor(
    "float32",
    Float32Array.from(featureVector),
    [1, featureVector.length]
  );

  const results = await activeSession.run({ [inputName]: inputTensor });
  const probOutputName = activeSession.outputNames[1];
  const probData = results[probOutputName].data;

  const maliciousProb = Number(probData[1]);
  let riskScore = Math.round(maliciousProb * 100);

  // Guardrail boost for high-risk structural indicators
  let heuristicFloor = 0;
  if (features.has_ip_address) heuristicFloor += 45;
  if (features.has_port) heuristicFloor += 15;
  if (features.has_suspicious_tld) heuristicFloor += 20;
  if (features.count_at > 0) heuristicFloor += 30;
  if (features.is_shortener) heuristicFloor += 20;
  if (features.suspicious_keyword_count >= 1) {
    heuristicFloor += Math.min(features.suspicious_keyword_count * 12, 36);
  }
  if (features.subdomain_depth >= 3) heuristicFloor += 15;

  // Apply the higher of the ML score or the heuristic floor (capped at 99)
  riskScore = Math.min(99, Math.max(riskScore, heuristicFloor));

  let verdict = "Safe";
  if (riskScore >= 70) verdict = "Phishing / Malicious";
  else if (riskScore >= 40) verdict = "Suspicious";

  return { maliciousProb: Number(maliciousProb.toFixed(4)), riskScore, verdict };
}


module.exports = { loadModel, predictUrlRisk };