import { useState, useCallback, useEffect } from "react";
import Login from "./components/Login";
import Upload from "./components/Upload";
import Dashboard from "./components/Dashboard";
import TransactionTable from "./components/TransactionTable";
import RiskPanel from "./components/RiskPanel";
import "./index.css";

export default function App() {
  const [user, setUser] = useState(() => {
    const saved = sessionStorage.getItem("finsight_user");
    return saved ? JSON.parse(saved) : null;
  });
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [selectedTx, setSelectedTx] = useState(null);

  // Auto-restore transactions from SQLite database on mount if logged in
  useEffect(() => {
    if (!user) return;

    const fetchExisting = async () => {
      try {
        const res = await fetch("http://localhost:5000/api/transactions");
        const json = await res.json();
        if (res.ok && json.transactions && json.transactions.length > 0) {
          setData(json);
          const frauds = json.transactions.filter((t) => t.prediction === "Fraud");
          setSelectedTx(frauds.length > 0 ? frauds[0] : json.transactions[0]);
        }
      } catch (e) {
        console.error("Could not load database transactions:", e);
      }
    };
    fetchExisting();
  }, [user]);

  const handleLogin = (loggedUser) => {
    setUser(loggedUser);
    sessionStorage.setItem("finsight_user", JSON.stringify(loggedUser));
  };

  const handleLogout = () => {
    setUser(null);
    sessionStorage.removeItem("finsight_user");
    setData(null);
    setSelectedTx(null);
  };

  const handleUpload = useCallback(async (file) => {
    setLoading(true);
    setError(null);
    const form = new FormData();
    form.append("file", file);
    try {
      const res = await fetch("http://localhost:5000/api/upload", {
        method: "POST",
        body: form,
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Upload failed");
      setData(json);
      // Auto-select first Fraud transaction, else select first transaction
      const frauds = json.transactions.filter((t) => t.prediction === "Fraud");
      setSelectedTx(frauds.length > 0 ? frauds[0] : json.transactions[0]);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  const handleReset = () => {
    setData(null);
    setSelectedTx(null);
  };

  return (
    <div className="app">
      <header className="header">
        <div className="header-inner">
          <div className="logo">
            <span className="logo-icon">⬡</span>
            <span className="logo-text">FinsightAI</span>
          </div>
          {user && (
            <div className="header-right" style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <span className="user-badge" style={{ fontSize: "0.75rem", color: "var(--muted)", fontFamily: "var(--font-mono)" }}>
                {user.email} ({user.role})
              </span>
              <button className="logout-btn" onClick={handleLogout}>
                Logout ↩
              </button>
            </div>
          )}
        </div>
      </header>

      <main className="main">
        {!user ? (
          <Login onLogin={handleLogin} />
        ) : !data ? (
          <Upload onUpload={handleUpload} loading={loading} error={error} role={user.role} />
        ) : (
          <div className="results">
            <div className="results-header">
              <h2 className="results-title">Analysis Complete</h2>
              {user.role === "Admin" && (
                <button className="reset-btn" onClick={handleReset}>
                  ↩ Upload New File
                </button>
              )}
            </div>
            <Dashboard summary={data.summary} transactions={data.transactions} />
            <div className="bottom-grid">
              <TransactionTable 
                transactions={data.transactions} 
                selectedTx={selectedTx}
                onSelectTx={setSelectedTx}
              />
              <RiskPanel 
                transactions={data.transactions} 
                summary={data.summary} 
                selectedTx={selectedTx}
                onSelectTx={setSelectedTx}
              />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
