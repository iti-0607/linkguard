import { Link, useLocation } from "react-router-dom";
import { ShieldCheck, History, Users, BarChart3, LogOut, LogIn } from "lucide-react";

export default function Navbar({ user, onLogout }) {
  const { pathname } = useLocation();

  const linkClass = (path) =>
    `flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition ${
      pathname === path
        ? "bg-blue-600/20 text-blue-400 border border-blue-500/30"
        : "text-slate-300 hover:text-white hover:bg-slate-800/70"
    }`;

  return (
    <nav className="sticky top-0 z-50 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur">
      <div className="max-w-6xl mx-auto px-4 h-16 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 font-bold text-lg text-white">
          <ShieldCheck className="w-6 h-6 text-blue-500" />
          <span>Link<span className="text-blue-400">Guard</span></span>
        </Link>

        <div className="flex items-center gap-2">
          <Link to="/" className={linkClass("/")}>Scanner</Link>
          <Link to="/history" className={linkClass("/history")}>
            <History className="w-4 h-4" /> History
          </Link>
          <Link to="/reports" className={linkClass("/reports")}>
            <Users className="w-4 h-4" /> Reports
          </Link>
          <Link to="/model-insights" className={linkClass("/model-insights")}>
            <BarChart3 className="w-4 h-4" /> ML Insights
          </Link>

          {user ? (
            <button
              onClick={onLogout}
              className="ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-slate-800 hover:bg-slate-700 text-slate-200 transition cursor-pointer"
            >
              <LogOut className="w-4 h-4" /> {user.name.split(" ")[0]}
            </button>
          ) : (
            <Link
              to="/auth"
              className="ml-2 flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm bg-blue-600 hover:bg-blue-500 text-white font-medium transition"
            >
              <LogIn className="w-4 h-4" /> Login
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}