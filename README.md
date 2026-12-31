# 🛡️ LinkGuard

### Phishing URL & Malicious Link Risk Scanner

**A full-stack MERN + Machine Learning web app that detects phishing, malware, and defacement URLs in real time — executing a 684 KB XGBoost ONNX model natively inside Node.js with zero Python microservice overhead.**

[Features](#-features) • [Architecture](#-architecture) • [Tech Stack](#-tech-stack) • [Setup](#-getting-started) • [API](#-key-api-endpoints) • [Retraining](#-retraining-the-ml-model-batch-feedback-loop)

---

## ✨ Features

- **⚡ Real-Time URL Risk Scanner** — Analyzes lexical, structural, and Shannon entropy features to return a **0–100 risk score**, verdict (`Safe`, `Suspicious`, or `Phishing / Malicious`), and triggered heuristic flags.
- **🧠 Native Node.js ML Inference (No FastAPI)** — Runs an XGBoost classifier exported to ONNX (`server/ml_models/phishing_model.onnx`) directly inside Express via `onnxruntime-node`.
- **🛡️ Hybrid ML + Heuristic Risk-Floor Guardrail** — Combines ONNX probability scoring with structural security rules (IP addresses, non-standard ports, suspicious TLDs, `@` symbols, URL shorteners, subdomain depth, and phishing keywords) so high-risk patterns are reliably caught.
- **🔐 Verified Email Authentication** — JWT-based authentication featuring:
  - Case-insensitive unique email index in MongoDB
  - 6-digit **Email OTP verification** on signup (Nodemailer + Gmail App Password)
  - **Forgot Password / Reset Password** OTP flow
  - Password visibility toggle and profile name editing from the navbar dropdown
- **🤝 Two-Way Community Threat Reports & Safe Browsing API** — Logged-in users can report URLs as **Unsafe** (phishing/malware) or **Safe** (false-positive corrections) and cast atomic upvotes (1 per user per domain + report type). New submissions are automatically checked against **Google Safe Browsing API v4 (`threatMatches:find`)**:
  - Reported `unsafe` + flagged by Safe Browsing → automatically marked **`verified`**
  - Reported `safe` + flagged by Safe Browsing → automatically marked **`rejected`**
  - Unflagged / ambiguous links → remain **`pending`** for admin review
- **👑 Role-Protected Admin Review Dashboard (`/admin`)** — Guarded by `requireAuth` and `requireAdmin` middleware verifying `ADMIN_EMAIL`. Displays all reports (including `rejected`) sorted with `pending` items first and highest community upvotes on top, alongside the user's claim (`safe`/`unsafe`), Safe Browsing result (`flagged`/`clean`), and one-click **Verify / Reject** controls.
- **🔄 Offline ML Retraining Feedback Loop** — Batch export script (`server/scripts/exportVerifiedReports.js`) dumps `verified` MongoDB reports into CSV (`server/exports/verified_reports.csv`) for offline merging, deduplication, and retraining in Jupyter Notebook.
- **📊 Scan History & ML Insights** — Personal scan history stored in MongoDB Atlas and an interactive Recharts dashboard displaying model performance metrics.

---

## 🏗️ Architecture

```mermaid
flowchart LR
    A[User / React Client] -->|URL Scan| B[Express API]
    B --> C[Feature Extractor<br/>strips http/https/www]
    C --> D[XGBoost ONNX Model<br/>onnxruntime-node]
    B --> E[Heuristic Risk Floor]
    B --> F[(MongoDB Atlas<br/>Community Reports)]
    D & E & F --> G[0-100 Risk Score & Verdict]

    A -->|Report Safe/Unsafe| H[Google Safe Browsing v4]
    H -->|Flagged / Clean| F
    I[Admin Dashboard /admin] -->|Verify / Reject| F
    F -->|exportVerifiedReports.js| J[CSV Export -> Retrain ONNX]
```

---

## 🔬 Engineering Highlights

### 1. Eliminating Dataset Scheme Bias

Kaggle's `malicious_phish.csv` dataset (~641,113 cleaned URLs) contains a well-known distribution skew: most **benign** entries omit `http://` / `https://`, while **phishing** and **defacement** entries frequently include them. Without normalization, an otherwise clean URL like `https://www.google.com/` scored **99/100** purely because of the extra `//` slashes and length, while `google.com/` scored **0/100**.

**Fix:** LinkGuard strips `http://`, `https://`, and leading `www.` before feature extraction in `server/utils/featureExtractor.js` to normalize inputs, then pairs the ONNX prediction with a **heuristic risk floor** in `server/utils/modelLoader.js` so genuinely malicious structural traits (e.g., `http://192.168.1.45:8080/login/verify-account?paypal=update`) still trigger high risk scores.

### 2. Model Performance (Test Set)

| Metric | Value |
| --- | --- |
| **Algorithm** | XGBoost Classifier (`XGBClassifier`, 200 estimators, `max_depth=6`) |
| **Dataset** | Kaggle `malicious_phish.csv` (~641,113 cleaned URLs) |
| **F1-Score** | ~0.9223 |
| **ROC-AUC** | ~0.9874 |
| **Exported Size** | 684 KB (`.onnx`) |

---

## 🛠️ Tech Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React.js (Vite), React Router, Tailwind CSS, Recharts, Axios, Lucide Icons |
| **Backend** | Node.js, Express.js, JWT, bcryptjs, Nodemailer |
| **Database** | MongoDB Atlas (Mongoose) |
| **ML & Inference** | Python, scikit-learn, XGBoost, `onnxmltools`, `onnxruntime-node` |
| **External APIs** | Google Safe Browsing API v4, Gmail SMTP (OTP emails) |
| **Deployment** | Vercel (Client), Render (Server) |

---

## 📁 Project Structure

```text
linkguard/
├── ml/                              # EDA, training & ONNX export
│   ├── 01_eda.ipynb
│   ├── 02_train_eval.ipynb
│   ├── extract_features.py
│   └── export_onnx.py
├── server/                          # Express + MongoDB + ONNX API
│   ├── middleware/
│   │   └── auth.js                  # requireAuth, optionalAuth, requireAdmin
│   ├── ml_models/
│   │   └── phishing_model.onnx
│   ├── models/
│   │   ├── User.js
│   │   └── CommunityReport.js       # reportType, externalCheck, status, upvotes
│   ├── routes/
│   │   ├── auth.js                  # Register, verify-email, login, OTP reset, profile
│   │   ├── scan.js                  # Feature extraction, ONNX inference & community check
│   │   └── reports.js               # Public GET, two-way POST, atomic upvote, admin triage
│   ├── scripts/
│   │   └── exportVerifiedReports.js # Exports verified reports to CSV for retraining
│   └── utils/
│       ├── featureExtractor.js
│       ├── modelLoader.js
│       ├── mailer.js
│       └── verifyExternal.js        # Google Safe Browsing API client
└── client/                          # Vite + React frontend
    ├── public/favicon.svg
    └── src/
        ├── api.js
        ├── App.jsx                  # Includes /admin route
        ├── components/Navbar.jsx
        └── pages/
            ├── Auth.jsx
            ├── Reports.jsx          # Two-way safe/unsafe reporting UI
            ├── Admin.jsx            # Admin review dashboard
            └── ...
```

---

## 🚀 Getting Started

### 1. Clone the Repository

```bash
git clone [https://github.com/iti-0607/linkguard.git](https://github.com/iti-0607/linkguard.git)
cd linkguard
```

### 2. Backend Setup (`server/`)

```bash
cd server
npm install
```

Create `server/.env`:

```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
JWT_SECRET=your_jwt_secret_key
EMAIL_USER=your-gmail@gmail.com
EMAIL_PASS=your16charapppassword
SAFE_BROWSING_KEY=your_google_safe_browsing_api_key
ADMIN_EMAIL=your_admin_login_email@gmail.com
```

> **Notes:**
> * For `EMAIL_PASS`, generate a 16-character **App Password** from Google Account → Security → 2-Step Verification → App passwords (remove all spaces).
> * For `SAFE_BROWSING_KEY`, enable the **Safe Browsing API** (not *Legacy*) in Google Cloud Console and create an API key.
> * `ADMIN_EMAIL` must match the verified account email used to access `/admin`.

Start the server:

```bash
npm run dev
```

### 3. Frontend Setup (`client/`)

```bash
cd ../client
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

---

## 🔌 Key API Endpoints

| Method | Endpoint | Auth | Description |
| --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public | Create unverified user & send 6-digit OTP email |
| `POST` | `/api/auth/verify-email` | Public | Verify email OTP & issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate verified user |
| `POST` | `/api/auth/forgot-password` | Public | Send password reset OTP email |
| `POST` | `/api/auth/reset-password` | Public | Verify OTP & set new password |
| `PUT` | `/api/auth/profile` | JWT | Update logged-in user's name |
| `POST` | `/api/scan` | Optional | Extract features, run ONNX + heuristic + community check |
| `GET` | `/api/reports` | Public | List non-rejected community reports |
| `POST` | `/api/reports` | JWT | Submit a `safe` or `unsafe` report (auto-checked via Safe Browsing) |
| `PATCH` | `/api/reports/:id/upvote` | JWT | Add 1 atomic upvote per user to a report |
| `GET` | `/api/reports/admin` | Admin JWT | List all reports (including `rejected`), sorted by status & upvotes |
| `PATCH` | `/api/reports/:id/status` | Admin JWT | Manually set report status (`pending`, `verified`, or `rejected`) |

---

## 🔄 Retraining the ML Model (Batch Feedback Loop)

1. **Export verified community reports** from MongoDB (`unsafe` → `1`, `safe` → `0`):
   ```bash
   cd server
   node scripts/exportVerifiedReports.js
   ```
   This writes `server/exports/verified_reports.csv` (ignored by Git via `.gitignore`).

2. **Merge & deduplicate** in your training notebook (`ml/02_train_eval.ipynb`):
   ```python
   import pandas as pd

   base_df = pd.read_csv("dataset.csv")[["url", "label"]]
   new_df = pd.read_csv("server/exports/verified_reports.csv")[["url", "label"]]

   combined_df = (
       pd.concat([base_df, new_df], ignore_index=True)
         .drop_duplicates(subset=["url"], keep="last")
         .reset_index(drop=True)
   )
   ```

3. **Retrain, re-export ONNX & swap:** Run feature extraction, training, evaluation, and `ml/export_onnx.py`, then replace `server/ml_models/phishing_model.onnx` and restart the server.

---

### 👩‍💻 Author

**Iti Agrawal** — [@iti-0607](https://github.com/iti-0607)

If you found this project helpful, feel free to leave a ⭐ on the repo!