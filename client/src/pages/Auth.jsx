import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, Loader2, Eye, EyeOff } from "lucide-react";
import api from "../api";

export default function Auth({ onAuth }) {
  // mode: "login" | "register" | "verify" | "forgot" | "reset"
  const [mode, setMode] = useState("login");
  const [form, setForm] = useState({ name: "", email: "", password: "", otp: "", newPassword: "" });
  const [showPass, setShowPass] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const navigate = useNavigate();

  const switchMode = (next) => {
    setMode(next);
    setError("");
    setInfo("");
    setShowPass(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    setInfo("");

    try {
      if (mode === "login") {
        const { data } = await api.post("/auth/login", {
          email: form.email,
          password: form.password,
        });
        localStorage.setItem("linkguard_token", data.token);
        localStorage.setItem("linkguard_user", JSON.stringify(data.user));
        onAuth(data.user);
        navigate("/");
      } else if (mode === "register") {
        const { data } = await api.post("/auth/register", {
          name: form.name,
          email: form.email,
          password: form.password,
        });
        setInfo(data.message);
        setMode("verify");
      } else if (mode === "verify") {
        const { data } = await api.post("/auth/verify-email", {
          email: form.email,
          otp: form.otp,
        });
        localStorage.setItem("linkguard_token", data.token);
        localStorage.setItem("linkguard_user", JSON.stringify(data.user));
        onAuth(data.user);
        navigate("/");
      } else if (mode === "forgot") {
        const { data } = await api.post("/auth/forgot-password", { email: form.email });
        setInfo(data.message);
        setMode("reset");
      } else if (mode === "reset") {
        const { data } = await api.post("/auth/reset-password", {
          email: form.email,
          otp: form.otp,
          newPassword: form.newPassword,
        });
        setInfo(data.message);
        setMode("login");
      }
    } catch (err) {
      if (err.response?.data?.needsVerification) {
        setError(err.response.data.error);
        setMode("verify");
      } else {
        setError(err.response?.data?.error || "Something went wrong");
      }
    } finally {
      setLoading(false);
    }
  };

  const titleMap = {
    login: "Welcome back",
    register: "Create your account",
    verify: "Verify your email",
    forgot: "Forgot password",
    reset: "Reset your password",
  };

  return (
    <div className="max-w-md mx-auto px-4 py-16">
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-8">
        <div className="flex flex-col items-center mb-6">
          <ShieldCheck className="w-10 h-10 text-blue-500 mb-2" />
          <h2 className="text-2xl font-bold text-white">{titleMap[mode]}</h2>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 text-rose-400 text-sm">
            {error}
          </div>
        )}
        {info && (
          <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-sm">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">Name</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Iti Agrawal"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          <div>
            <label className="block text-xs text-slate-400 mb-1">Email</label>
            <input
              type="email"
              required
              disabled={mode === "verify" || mode === "reset"}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white disabled:opacity-60 focus:outline-none focus:border-blue-500"
            />
          </div>

          {(mode === "login" || mode === "register") && (
            <div>
              <div className="flex justify-between items-center mb-1">
                <label className="text-xs text-slate-400">Password</label>
                {mode === "login" && (
                  <button
                    type="button"
                    onClick={() => switchMode("forgot")}
                    className="text-xs text-blue-400 hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                )}
              </div>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-white cursor-pointer"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          {(mode === "verify" || mode === "reset") && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">6-Digit OTP</label>
              <input
                type="text"
                required
                maxLength={6}
                value={form.otp}
                onChange={(e) => setForm({ ...form, otp: e.target.value })}
                placeholder="123456"
                className="w-full px-3.5 py-2.5 rounded-lg bg-slate-950 border border-slate-700 text-white tracking-widest focus:outline-none focus:border-blue-500"
              />
            </div>
          )}

          {mode === "reset" && (
            <div>
              <label className="block text-xs text-slate-400 mb-1">New Password</label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  required
                  value={form.newPassword}
                  onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-3.5 py-2.5 pr-10 rounded-lg bg-slate-950 border border-slate-700 text-white focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPass(!showPass)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-white cursor-pointer"
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin" />}
            {mode === "login" && "Sign In"}
            {mode === "register" && "Send Verification OTP"}
            {mode === "verify" && "Verify & Continue"}
            {mode === "forgot" && "Send Reset OTP"}
            {mode === "reset" && "Update Password"}
          </button>
        </form>

        <div className="text-center text-sm text-slate-400 mt-6 space-x-1">
          {mode === "login" ? (
            <>
              <span>Don&apos;t have an account?</span>
              <button type="button" onClick={() => switchMode("register")} className="text-blue-400 hover:underline font-medium cursor-pointer">
                Register
              </button>
            </>
          ) : (
            <button type="button" onClick={() => switchMode("login")} className="text-blue-400 hover:underline font-medium cursor-pointer">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}