import os
import json
import joblib
from onnxmltools import convert_xgboost
from onnxmltools.convert.common.data_types import FloatTensorType

# Load the saved XGBoost pipeline
pipeline = joblib.load("xgb_model.joblib")
with open("feature_order.json", "r") as f:
    feature_names = json.load(f)

xgb_clf = pipeline.named_steps["clf"]
# XGBoost ONNX converter works best with feature names f0, f1, ..., f22
xgb_clf.get_booster().feature_names = [f"f{i}" for i in range(len(feature_names))]

initial_type = [("float_input", FloatTensorType([None, len(feature_names)]))]
onnx_model = convert_xgboost(xgb_clf, initial_types=initial_type, target_opset=15)

os.makedirs("../server/ml_models", exist_ok=True)
output_path = "../server/ml_models/phishing_model.onnx"

with open(output_path, "wb") as f:
    f.write(onnx_model.SerializeToString())

size_mb = os.path.getsize(output_path) / (1024 * 1024)
print(f"Exported XGBoost ONNX model to {output_path} ({size_mb:.2f} MB)")