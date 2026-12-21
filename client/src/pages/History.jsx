import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Loader2, Clock, ShieldCheck, AlertTriangle, ShieldAlert } from "lucide-react";
import api from "../api";

export default function History({ user }) {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }

    api
      .get("/scan/history")
      .then(({ data }) => setScans(data))
      .catch((err) =>
        setError(err.response?.data?.error || "Could not load scan history")
      )
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <Clock className="w-10 h-10 text-slate-500 mx-auto mb-3" />
        <h2 className="text-xl font-bold text-white mb-2">Sign in to view your history</h2>
        <p className="text-slate-400 mb-6">
          Every URL you scan while logged in is saved here for quick reference.
        </p>
        <Link
          to="/auth"
          className="px-5 py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-medium"
        >
          Go to Login
        </Link>
      </div>
    );
  }

  const getBadge = (verdict) => {
    if (verdict === "Safe") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
          <ShieldCheck className="w-3.5 h-3.5" /> Safe
        </span>
      );
    }
    if (verdict === "Suspicious") {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/30">
          <AlertTriangle className="w-3.5 h-3.5" /> Suspicious
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-medium bg-rose-500/10 text-rose-400 border border-rose-500/30">
        <ShieldAlert className="w-3.5 h-3.5" /> Malicious
      </span>
    );
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-10">
      <h1 className="text-2xl font-bold text-white mb-6">Your Scan History</h1>

      {loading ? (
        <div className="flex justify-center py-12">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      ) : error ? (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
          {error}
        </div>
      ) : scans.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400">
          No scans saved yet. Head over to the Scanner to check your first URL!
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/70 text-slate-300">
              <tr>
                <th className="px-4 py-3 font-medium">URL</th>
                <th className="px-4 py-3 font-medium">Verdict</th>
                <th className="px-4 py-3 font-medium">Risk Score</th>
                <th className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {scans.map((scan) => (
                <tr key={scan._id} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 text-slate-200 max-w-md truncate">{scan.url}</td>
                  <td className="px-4 py-3">{getBadge(scan.verdict)}</td>
                  <td className="px-4 py-3 font-semibold text-white">{scan.riskScore}/100</td>
                  <td className="px-4 py-3 text-slate-400 whitespace-nowrap">
                    {new Date(scan.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}