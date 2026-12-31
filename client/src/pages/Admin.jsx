import { useEffect, useState } from "react";
import { Check, X, ThumbsUp, Loader2, ShieldAlert } from "lucide-react";
import api from "../api";

export default function Admin() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchAdminReports = () => {
    setLoading(true);
    api
      .get("/reports/admin")
      .then(({ data }) => {
        setReports(data);
        setError("");
      })
      .catch((err) =>
        setError(err.response?.data?.error || "Admin access required")
      )
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchAdminReports();
  }, []);

  const updateStatus = async (id, status) => {
    try {
      const { data } = await api.patch(`/reports/${id}/status`, { status });
      setReports((prev) => prev.map((r) => (r._id === id ? data : r)));
    } catch (err) {
      alert(err.response?.data?.error || "Could not update status");
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="w-6 h-6 animate-spin text-blue-500" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center text-rose-400">
        <ShieldAlert className="w-8 h-8 mx-auto mb-2" />
        <p className="font-medium">{error}</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Admin Review Dashboard</h1>
        <p className="text-sm text-slate-400">
          Review pending community reports, check votes, and verify or reject them.
        </p>
      </div>

      <div className="space-y-3">
        {reports.map((report) => (
          <div
            key={report._id}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-4 rounded-xl bg-slate-900/80 border border-slate-800"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-medium text-white truncate max-w-md">
                  {report.url}
                </p>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${
                    report.reportType === "safe"
                      ? "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-400 border border-rose-500/30"
                  }`}
                >
                  Claim: {report.reportType || "unsafe"}
                </span>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 uppercase">
                  API: {report.externalCheck || "unchecked"}
                </span>
                <span
                  className={`text-[10px] px-2 py-0.5 rounded-full font-semibold uppercase ${
                    report.status === "verified"
                      ? "bg-blue-500/20 text-blue-400"
                      : report.status === "rejected"
                      ? "bg-slate-700 text-slate-400"
                      : "bg-amber-500/15 text-amber-400"
                  }`}
                >
                  {report.status}
                </span>
              </div>
              <p className="text-xs text-slate-400">{report.reason}</p>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 text-slate-200 text-xs font-medium">
                <ThumbsUp className="w-3.5 h-3.5 text-blue-400" />
                {report.upvotes}
              </span>
              <button
                onClick={() => updateStatus(report._id, "verified")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" /> Verify
              </button>
              <button
                onClick={() => updateStatus(report._id, "rejected")}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-medium cursor-pointer"
              >
                <X className="w-3.5 h-3.5" /> Reject
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}