import { useState } from "react";
import { ShieldAlert, ShieldCheck, AlertTriangle, Search, Loader2, Flag } from "lucide-react";
import api from "../api";

const SAMPLE_URLS = [
  "https://www.google.com/search?q=machine+learning",
  "http://192.168.1.45:8080/login/verify-account?paypal=update",
  "signin.eby.de.zukruygxctzmmqi.civpro.co.za",
];

export default function Scanner() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  const handleScan = async (e, overrideUrl) => {
    if (e) e.preventDefault();
    const target = (overrideUrl ?? url).trim();
    if (!target) return;

    setLoading(true);
    setError("");
    try {
      const { data } = await api.post("/scan", { url: target });
      setResult(data);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to scan URL. Is the server running?");
    } finally {
      setLoading(false);
    }
  };

  const getBadgeStyle = (verdict) => {
    if (verdict === "Safe") {
      return {
        bg: "bg-emerald-500/10 border-emerald-500/30 text-emerald-400",
        bar: "bg-emerald-500",
        icon: <ShieldCheck className="w-7 h-7 text-emerald-400" />,
      };
    }
    if (verdict === "Suspicious") {
      return {
        bg: "bg-amber-500/10 border-amber-500/30 text-amber-400",
        bar: "bg-amber-500",
        icon: <AlertTriangle className="w-7 h-7 text-amber-400" />,
      };
    }
    return {
      bg: "bg-rose-500/10 border-rose-500/30 text-rose-400",
      bar: "bg-rose-500",
      icon: <ShieldAlert className="w-7 h-7 text-rose-400" />,
    };
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-12">
      <div className="text-center mb-10">
        <h1 className="text-4xl font-extrabold tracking-tight text-white mb-3">
          Phishing & Malicious Link Scanner
        </h1>
        <p className="text-slate-400 max-w-2xl mx-auto">
          Paste any URL to analyze 23 lexical, structural, and entropy features using an
          XGBoost model running natively in Node.js via ONNX Runtime.
        </p>
      </div>

      <form onSubmit={handleScan} className="flex flex-col sm:flex-row gap-3 mb-4">
        <div className="relative flex-1">
          <Search className="w-5 h-5 text-slate-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://example.com/login or suspicious-link.xyz"
            className="w-full pl-11 pr-4 py-3 rounded-xl bg-slate-900 border border-slate-700 text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
        >
          {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : "Scan URL"}
        </button>
      </form>

      <div className="flex flex-wrap gap-2 mb-10 justify-center">
        <span className="text-xs text-slate-500 self-center mr-1">Try sample:</span>
        {SAMPLE_URLS.map((sample) => (
          <button
            key={sample}
            type="button"
            onClick={() => {
              setUrl(sample);
              handleScan(null, sample);
            }}
            className="text-xs px-2.5 py-1 rounded-full bg-slate-800/80 hover:bg-slate-700 text-slate-300 border border-slate-700 truncate max-w-xs cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          {error}
        </div>
      )}

      {result && (() => {
        const style = getBadgeStyle(result.verdict);
        return (
          <div className="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                {style.icon}
                <div>
                  <span className={`inline-block px-3 py-0.5 rounded-full text-xs font-semibold border ${style.bg}`}>
                    {result.verdict}
                  </span>
                  <p className="text-sm text-slate-400 mt-1 break-all">{result.url}</p>
                </div>
              </div>
              <div className="text-right">
                <div className="text-3xl font-extrabold text-white">{result.riskScore}/100</div>
                <div className="text-xs text-slate-400">Risk Score</div>
              </div>
            </div>

            <div className="w-full h-3 rounded-full bg-slate-800 overflow-hidden">
              <div
                className={`h-full transition-all duration-500 ${style.bar}`}
                style={{ width: `${result.riskScore}%` }}
              />
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-200 mb-2 flex items-center gap-1.5">
                <Flag className="w-4 h-4 text-blue-400" /> Triggered Signals
              </h3>
              {result.triggeredFlags?.length > 0 ? (
                <ul className="space-y-1.5">
                  {result.triggeredFlags.map((flag, i) => (
                    <li
                      key={i}
                      className="text-sm text-slate-300 bg-slate-800/60 border border-slate-700/60 px-3 py-2 rounded-lg"
                    >
                      {flag}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-emerald-400">No high-risk lexical signals detected.</p>
              )}
            </div>

            <div>
              <h3 className="text-sm font-semibold text-slate-200 mb-3">
                Extracted Lexical Features
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {Object.entries(result.features || {}).map(([key, val]) => (
                  <div
                    key={key}
                    className="p-2.5 rounded-lg bg-slate-950/70 border border-slate-800"
                  >
                    <div className="text-[11px] text-slate-400 truncate">{key}</div>
                    <div className="text-sm font-semibold text-slate-100 mt-0.5">{val}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}