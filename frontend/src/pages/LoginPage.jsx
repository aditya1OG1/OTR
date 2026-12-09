import { useState } from "react";
import Notice from "../components/common/Notice";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, notice } = useAuth();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(username.trim(), password);
    } catch (err) {
      setError(err.message);
      setPassword("");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login-page">
      <form className="login-card" onSubmit={submit} noValidate>
        <div className="brand large">
          <span className="brand-mark">OTR</span>
          <div>
            <strong>OTR Monitor</strong>
            <small>Risk Management console</small>
          </div>
        </div>
        <h1>Sign in</h1>
        <p className="muted">Authorised RMS personnel only.</p>
        {notice && !error && <Notice tone="info">{notice}</Notice>}
        <Notice tone="critical">{error}</Notice>
        <label>
          Username
          <input autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        <button type="submit" className="button primary block" disabled={busy || !username || !password}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
