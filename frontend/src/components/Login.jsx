import { useState } from "react";

export default function Login({ onLogin }) {
  const [isLoginMode, setIsLoginMode] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSuccessMsg("");
    setLoading(true);

    const endpoint = isLoginMode ? "/api/login" : "/api/signup";
    try {
      const res = await fetch(`http://localhost:5000${endpoint}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role: "User" }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Authentication failed");

      if (isLoginMode) {
        onLogin(json.user);
      } else {
        setSuccessMsg("Account registered successfully! You can sign in now.");
        setIsLoginMode(true);
        setPassword("");
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleMode = () => {
    setIsLoginMode((prev) => !prev);
    setError("");
    setSuccessMsg("");
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <div className="login-header">
          <div className="login-logo">⬡</div>
          <h2 className="login-title">FinsightAI Portal</h2>
          <p className="login-subtitle">
            {isLoginMode ? "Sign in to access your dashboard" : "Register a new standard user account"}
          </p>
        </div>

        {successMsg && <div className="login-success">✓ {successMsg}</div>}
        {error && <div className="login-error">⚠ {error}</div>}

        <form onSubmit={handleSubmit} className="login-form">
          <div className="form-group">
            <label htmlFor="email">Email Address</label>
            <input
              type="email"
              id="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. saba@gmail.com"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Password</label>
            <input
              type="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter password"
              required
            />
          </div>

          <button type="submit" className="login-btn" disabled={loading}>
            {loading ? "Processing..." : isLoginMode ? "Sign In" : "Register Account"}
          </button>
        </form>

        <div className="login-toggle">
          {isLoginMode ? (
            <p>
              Don't have an account yet?{" "}
              <button type="button" className="toggle-btn" onClick={handleToggleMode}>
                Create Account
              </button>
            </p>
          ) : (
            <p>
              Already have an account?{" "}
              <button type="button" className="toggle-btn" onClick={handleToggleMode}>
                Sign In
              </button>
            </p>
          )}
        </div>

        <div className="login-footer">
          Admin Access: <code>saba@gmail.com</code> / <code>123</code>
        </div>
      </div>
    </div>
  );
}
