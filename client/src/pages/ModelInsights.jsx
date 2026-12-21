import {
    ResponsiveContainer,
    BarChart,
    Bar,
    XAxis,
    YAxis,
    Tooltip,
    CartesianGrid,
  } from "recharts";
  import metricsData from "../data/model_metrics.json";
  import importanceRaw from "../data/feature_importance.json";
  
  export default function ModelInsights() {
    const topFeatures = Object.entries(importanceRaw)
      .slice(0, 12)
      .map(([name, value]) => ({ name, importance: Number((value * 100).toFixed(2)) }))
      .reverse();
  
    return (
      <div className="max-w-5xl mx-auto px-4 py-10 space-y-10">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">ML Pipeline & Model Insights</h1>
          <p className="text-sm text-slate-400">
            Trained on ~641,113 cleaned URLs from Kaggle&apos;s malicious_phish.csv dataset.
            XGBoost was exported to a lightweight 684 KB ONNX model for native Node.js inference.
          </p>
        </div>
  
        <div className="overflow-x-auto rounded-2xl border border-slate-800 bg-slate-900/70">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-800/70 text-slate-300">
              <tr>
                <th className="px-4 py-3">Model</th>
                <th className="px-4 py-3">Precision</th>
                <th className="px-4 py-3">Recall</th>
                <th className="px-4 py-3">F1-Score</th>
                <th className="px-4 py-3">ROC-AUC</th>
                <th className="px-4 py-3">PR-AUC</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800">
              {metricsData.map((row) => (
                <tr key={row.Model} className="hover:bg-slate-800/40">
                  <td className="px-4 py-3 font-semibold text-white">
                    {row.Model}
                    {row.Model === "XGBoost" && (
                      <span className="ml-2 text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                        Deployed (ONNX)
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-slate-300">{row.Precision}</td>
                  <td className="px-4 py-3 text-slate-300">{row.Recall}</td>
                  <td className="px-4 py-3 text-emerald-400 font-semibold">{row["F1-Score"]}</td>
                  <td className="px-4 py-3 text-slate-300">{row["ROC-AUC"]}</td>
                  <td className="px-4 py-3 text-slate-300">{row["PR-AUC"]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
  
        <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
          <h2 className="text-lg font-semibold text-white mb-4">
            Top 12 Feature Importances (%)
          </h2>
          <div className="h-96">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topFeatures} layout="vertical" margin={{ left: 30, right: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                <XAxis type="number" stroke="#94a3b8" fontSize={12} />
                <YAxis type="category" dataKey="name" stroke="#cbd5e1" fontSize={12} width={150} />
                <Tooltip
                  contentStyle={{ backgroundColor: "#0f172a", border: "1px solid #334155" }}
                />
                <Bar dataKey="importance" fill="#3b82f6" radius={[0, 6, 6, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    );
  }