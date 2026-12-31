import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ThumbsUp, Flag, Loader2, LogIn } from "lucide-react";
import api from "../api";

export default function Reports({ user }) {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [url, setUrl] = useState("");
  const [reason, setReason] = useState("");
  const [reportType, setReportType] = useState("unsafe");
  const [submitting, setSubmitting] = useState(false);

  const fetchReports = () => {
    api
      .get("/reports")
      .then(({ data }) => setReports(data))
      .catch(console.error)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchReports();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!url.trim() || !reason.trim()) return;
    setSubmitting(true);
    try {
      await api.post("/reports", {
        url: url.trim(),
        reason: reason.trim(),
        reportType,
      });
      setUrl("");
      setReason("");
      setReportType("unsafe");
      fetchReports();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (id) => {
    if (!user) return alert("Please log in to upvote a report.");
    try {
      const { data } = await api.patch(`/reports/${id}/upvote`);
      setReports((prev) => prev.map((r) => (r._id === id ? data : r)));
    } catch (err) {
      alert(err.response?.data?.error || "Could not upvote");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Community Threat Reports</h1>
        <p className="text-sm text-slate-400">
          Report suspicious links or false positives to help improve LinkGuard.
        </p>
      </div>

      {user ? (
        <form
          onSubmit={handleSubmit}
          className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-3"
        >
          <div className="flex flex-col sm:flex-row gap-3">
            <select
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="px-3 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white text-sm focus:outline-none focus:border-blue-500"
            >
              <option value="unsafe">Report as Unsafe</option>
              <option value="safe">Report as Safe</option>
            </select>
            <input
              type="text"
              required
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder={
                reportType === "safe"
                  ? "Safe URL (e.g., https://example.com)"
                  : "Suspicious URL (e.g., http://fake-bank-login.xyz)"
              }
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
            <input
              type="text"
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={
                reportType === "safe"
                  ? "Reason (e.g., Legitimate site flagged wrongly)"
                  : "Reason (e.g., Fake UPI login page)"
              }
              className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2.5 rounded-lg bg-rose-600 hover:bg-rose-500 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Flag className="w-4 h-4" /> Report
            </button>
          </div>
        </form>
      ) : (
        <div className="rounded-2xl bg-slate-900/60 border border-slate-800 p-5 flex items-center justify-between gap-4">
          <p className="text-sm text-slate-300">
            Log in to submit or upvote a community threat report.
          </p>
          <Link
            to="/auth"
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium shrink-0"
          >
            <LogIn className="w-4 h-4" /> Login
          </Link>
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
        </div>
      ) : reports.length === 0 ? (
        <div className="p-8 rounded-2xl bg-slate-900/60 border border-slate-800 text-center text-slate-400">
          No community reports yet.
        </div>
      ) : (
        <div className="space-y-3">
          {reports.map((report) => (
            <div
              key={report._id}
              className="flex items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/70 border border-slate-800"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <p className="text-sm font-medium text-white truncate">{report.url}</p>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase shrink-0 ${
                      report.reportType === "safe"
                        ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                        : "bg-slate-800 text-slate-300 border border-slate-700"
                    }`}
                  >
                    {report.reportType || "unsafe"}
                  </span>
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase shrink-0 ${
                      report.status === "verified"
                        ? "bg-rose-500/20 text-rose-400 border border-rose-500/30"
                        : "bg-amber-500/15 text-amber-400 border border-amber-500/30"
                    }`}
                  >
                    {report.status || "pending"}
                  </span>
                </div>
                <p className="text-xs text-slate-400 mt-0.5">{report.reason}</p>
              </div>
              <button
                onClick={() => handleUpvote(report._id)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium shrink-0 cursor-pointer"
              >
                <ThumbsUp className="w-3.5 h-3.5 text-blue-400" />
                {report.upvotes}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}