import { useState, useRef, useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { ShieldCheck, History, Users, BarChart3, LogOut, LogIn, User, Pencil, Check, X } from "lucide-react";
import api from "../api";

export default function Navbar({ user, onLogout, onUpdateUser }) {
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const [editing, setEditing] = useState(false);
  const [newName, setNewName] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    setNewName(user?.name || "");
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
        setEditing(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSaveName = async () => {
    if (!newName.trim()) return;
    setSaving(true);
    try {
      const { data } = await api.put("/auth/profile", { name: newName.trim() });
      localStorage.setItem("linkguard_user", JSON.stringify(data.user));
      if (onUpdateUser) onUpdateUser(data.user);
      setEditing(false);
    } catch (err) {
      alert(err.response?.data?.error || "Failed to update name");
    } finally {
      setSaving(false);
    }
  };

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
            <div className="relative ml-2" ref={dropdownRef}>
              <button
                onClick={() => setMenuOpen((prev) => !prev)}
                className="w-9 h-9 rounded-full bg-slate-800 hover:bg-slate-700 border border-slate-700 flex items-center justify-center text-slate-200 transition cursor-pointer"
                title={user.name}
              >
                <User className="w-4 h-4" />
              </button>

              {menuOpen && (
                <div className="absolute right-0 mt-2 w-64 rounded-xl bg-slate-900 border border-slate-800 shadow-xl p-3 space-y-3">
                  <div className="pb-2 border-b border-slate-800">
                    {editing ? (
                      <div className="flex items-center gap-1.5">
                        <input
                          type="text"
                          value={newName}
                          onChange={(e) => setNewName(e.target.value)}
                          className="flex-1 px-2.5 py-1 text-sm rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                          autoFocus
                        />
                        <button
                          onClick={handleSaveName}
                          disabled={saving}
                          className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white cursor-pointer"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => {
                            setEditing(false);
                            setNewName(user.name);
                          }}
                          className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{user.name}</p>
                          <p className="text-xs text-slate-400 truncate">{user.email}</p>
                        </div>
                        <button
                          onClick={() => setEditing(true)}
                          className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white cursor-pointer"
                          title="Edit name"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <button
                    onClick={() => {
                      setMenuOpen(false);
                      onLogout();
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-rose-400 hover:bg-rose-500/10 transition cursor-pointer"
                  >
                    <LogOut className="w-4 h-4" /> Log out
                  </button>
                </div>
              )}
            </div>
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