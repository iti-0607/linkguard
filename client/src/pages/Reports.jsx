import { useEffect, useState } from "react";
import { ThumbsUp, Flag, Loader2 } from "lucide-react";
import api from "../api";

export default function Reports() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [url, setUrl] = useState("");
  const [reason, setReason] = useState("");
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
      await api.post("/reports", { url: url.trim(), reason: reason.trim() });
      setUrl("");
      setReason("");
      fetchReports();
    } catch (err) {
      alert(err.response?.data?.error || "Failed to submit report");
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpvote = async (id) => {
    try {
      const { data } = await api.patch(`/reports/${id}/upvote`);
      setReports((prev) => prev.map((r) => (r._id === id ? data : r)));
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-white mb-1">Community Threat Reports</h1>
        <p className="text-sm text-slate-400">
          Report phishing links so future scans flag them automatically.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl bg-slate-900/80 border border-slate-800 p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-3">
          <input
            type="text"
            required
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="Suspicious URL (e.g., http://fake-bank-login.xyz)"
            className="flex-1 px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
          />
          <input
            type="text"
            required
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Reason (e.g., Fake UPI login page)"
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
                <p className="text-sm font-medium text-white truncate">{report.url}</p>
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