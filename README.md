# LinkGuard — Phishing URL & Malicious Link Risk Scanner

**LinkGuard** is a full-stack **MERN + Machine Learning** web application that detects phishing, malware, and defacement URLs in real time. Instead of spinning up a separate Python microservice (like FastAPI), the trained **XGBoost** classifier is exported to a lightweight **684 KB ONNX model** and executed natively inside **Node.js** via `onnxruntime-node`.

---

## Features

- **Real-Time URL Risk Scanner** — Analyzes lexical, structural, and Shannon entropy features to return a **0–100 risk score**, verdict (`Safe`, `Suspicious`, or `Phishing / Malicious`), and triggered heuristic flags.
- **Native Node.js ML Inference (No FastAPI)** — Runs an XGBoost classifier exported to ONNX (`server/ml_models/phishing_model.onnx`) directly in Express using `onnxruntime-node`.
- **Hybrid ML + Heuristic Risk-Floor Guardrail** — Combines ONNX probability scoring with structural security rules (IP addresses, non-standard ports, suspicious TLDs, `@` symbols, URL shorteners, subdomain depth, and phishing keywords) so high-risk patterns are reliably caught.
- **Verified Email Authentication** — JWT-based authentication with:
  - One email = one account (case-insensitive unique index in MongoDB)
  - 6-digit **Email OTP verification** on signup (via Nodemailer + Gmail App Password)
  - **Forgot Password / Reset Password** OTP flow
  - Password visibility toggle and profile name editing from the navbar dropdown
- **Community Threat Reports (Live Feedback Loop)** — Logged-in users can report suspicious URLs (with their name attached) and upvote existing reports. Future scans automatically cross-check against `CommunityReport` records and elevate the risk score for reported domains.
- **Scan History & ML Insights** — Personal scan history stored in MongoDB Atlas and an interactive Recharts dashboard displaying model performance metrics.

---

## Architecture & Engineering Highlights

### 1. Eliminating Dataset Scheme Bias
Kaggle's `malicious_phish.csv` dataset (~641,113 cleaned URLs) contains a well-known distribution skew: most **benign** entries omit `http://` / `https://`, while **phishing** and **defacement** entries frequently include them. Without normalization, an otherwise clean URL like `https://www.google.com/` scored **99/100** purely because of the extra `//` slashes and length, while `google.com/` scored **0/100**.

**Fix:** LinkGuard strips `http://`, `https://`, and leading `www.` before feature extraction in `server/utils/featureExtractor.js` to normalize inputs, then pairs the ONNX prediction with a **heuristic risk floor** in `server/utils/modelLoader.js` so genuinely malicious structural traits (e.g., `http://192.168.1.45:8080/login/verify-account?paypal=update`) still trigger high risk scores.

### 2. Model Performance (Test Set)
- **Algorithm:** XGBoost Classifier (`XGBClassifier`, 200 estimators, `max_depth=6`)
- **Dataset:** Kaggle `malicious_phish.csv` (~641,113 cleaned URLs)
- **F1-Score:** ~0.9223
- **ROC-AUC:** ~0.9874
- **Exported Size:** 684 KB (`.onnx`)

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React.js (Vite), Tailwind CSS, Recharts, Axios, Lucide Icons |
| **Backend** | Node.js, Express.js, JWT, bcryptjs, Nodemailer |
| **Database** | MongoDB Atlas (Mongoose) |
| **ML & Inference** | Python, scikit-learn, XGBoost, `onnxmltools`, `onnxruntime-node` |
| **Deployment** | Vercel (Client), Render (Server) |

---

## Project Structure

```text
linkguard/
├── ml/                          # EDA, training & ONNX export
│   ├── 01_eda.ipynb
│   ├── 02_train_eval.ipynb
│   ├── extract_features.py
│   └── export_onnx.py
├── server/                      # Express + MongoDB + ONNX API
│   ├── middleware/auth.js
│   ├── ml_models/phishing_model.onnx
│   ├── models/
│   │   ├── User.js
│   │   └── CommunityReport.js
│   ├── routes/
│   │   ├── auth.js
│   │   ├── scan.js
│   │   └── reports.js
│   └── utils/
│       ├── featureExtractor.js
│       ├── modelLoader.js
│       └── mailer.js
└── client/                      # Vite + React frontend
    ├── public/favicon.svg
    └── src/
        ├── api.js
        ├── App.jsx
        ├── components/Navbar.jsx
        └── pages/
            ├── Auth.jsx
            ├── Reports.jsx
            └── ...
```

---

## Getting Started (Local Setup)

### 1. Clone the Repository
```bash
git clone https://github.com/iti-0607/linkguard.git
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
```
> **Note:** For `EMAIL_PASS`, generate a 16-character **App Password** from Google Account → Security → 2-Step Verification → App passwords (remove all spaces).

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

## Key API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Create unverified user & send 6-digit OTP email |
| `POST` | `/api/auth/verify-email` | Public | Verify email OTP & issue JWT |
| `POST` | `/api/auth/login` | Public | Authenticate verified user |
| `POST` | `/api/auth/forgot-password` | Public | Send password reset OTP email |
| `POST` | `/api/auth/reset-password` | Public | Verify OTP & set new password |
| `PUT` | `/api/auth/profile` | JWT | Update logged-in user's name |
| `POST` | `/api/scan` | Optional | Extract features, run ONNX + heuristic + community check |
| `GET` | `/api/reports` | Public | List community phishing reports |
| `POST` | `/api/reports` | JWT | Submit a new phishing report with reporter name |
| `PATCH` | `/api/reports/:id/upvote` | Public | Upvote an existing community report |

---

## Author

**Iti Agrawal** — GitHub: [@iti-0607](https://github.com/iti-0607)