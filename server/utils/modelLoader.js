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

async function predictUrlRisk(featureVector) {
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
  const riskScore = Math.round(maliciousProb * 100);

  let verdict = "Safe";
  if (riskScore >= 70) verdict = "Phishing / Malicious";
  else if (riskScore >= 40) verdict = "Suspicious";

  return { maliciousProb: Number(maliciousProb.toFixed(4)), riskScore, verdict };
}

module.exports = { loadModel, predictUrlRisk };