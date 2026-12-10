import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Notice from "../components/common/Notice";
import { Brand } from "../components/layout/AppShell";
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
    <div className="grid min-h-screen place-items-center bg-[radial-gradient(circle_at_top_left,#172554_0%,var(--background)_60%)] p-4">
      <Card className="w-full max-w-sm p-6 shadow-2xl">
        <form className="flex flex-col gap-3.5" onSubmit={submit} noValidate>
          <Brand subtitle="MCX · Risk Management console" />
          <div>
            <h1 className="text-lg font-semibold">Sign in</h1>
            <p className="text-sm text-muted-foreground">Authorised RMS personnel only.</p>
          </div>
          {notice && !error && <Notice tone="info">{notice}</Notice>}
          <Notice tone="critical">{error}</Notice>
          <Label>
            Username
            <Input className="h-9" autoFocus autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </Label>
          <Label>
            Password
            <Input className="h-9" type="password" autoComplete="current-password" value={password}
              onChange={(e) => setPassword(e.target.value)} required />
          </Label>
          <Button type="submit" size="lg" className="w-full" disabled={busy || !username || !password}>
            {busy ? "Signing in…" : "Sign in"}
          </Button>
        </form>
      </Card>
    </div>
  );
}
