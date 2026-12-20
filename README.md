# LinkGuard

End-to-end **Phishing URL & Malicious Link Risk Scanner** built with a full Machine Learning pipeline (Python, Scikit-learn, XGBoost, ONNX) and the **MERN stack** (MongoDB, Express.js, React.js, Node.js).

Instead of relying on slow live webpage scraping or simple keyword blacklists, LinkGuard extracts lexical, structural, and entropy-based features directly from raw URL strings to score risk and explain which patterns triggered the flag.

---

## Project Structure

```text
linkguard/
├── ml/
│   ├── data/                  # Raw dataset (gitignored)
│   ├── notebooks/
│   │   ├── 01_eda.ipynb       # Data inspection, cleaning & visual EDA
│   │   └── 02_train_eval.ipynb
│   ├── extract_features.py    # Lexical & structural URL feature extractor
│   └── export_onnx.py         # Export trained pipeline to ONNX
├── server/                    # Node.js + Express + MongoDB + onnxruntime-node
└── client/                    # React frontend scanner & dashboard