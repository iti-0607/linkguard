import { useState } from "react";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import Scanner from "./pages/Scanner";
import Auth from "./pages/Auth";
import History from "./pages/History";
import Reports from "./pages/Reports";
import ModelInsights from "./pages/ModelInsights";
import Admin from "./pages/Admin";


export default function App() {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem("linkguard_user");
    return saved ? JSON.parse(saved) : null;
  });

  const handleLogout = () => {
    localStorage.removeItem("linkguard_token");
    localStorage.removeItem("linkguard_user");
    setUser(null);
  };

  return (
    <BrowserRouter>
      <div className="min-h-screen bg-[#090d16] text-slate-100">
        <Navbar user={user} onLogout={handleLogout} onUpdateUser={setUser} />
        <Routes>
          <Route path="/" element={<Scanner />} />
          <Route path="/auth" element={<Auth onAuth={setUser} />} />
          <Route path="/history" element={<History user={user} />} />
          <Route path="/reports" element={<Reports user={user} />} />
          <Route path="/model-insights" element={<ModelInsights />} />
          <Route path="/admin" element={<Admin />} />

        </Routes>
      </div>
    </BrowserRouter>
  );
}