import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import Notice from "../components/common/Notice";
import Brand from "../components/layout/Brand";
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
    <div className="flex min-h-screen flex-col items-center justify-center bg-[radial-gradient(circle_at_top_left,#172554_0%,var(--background)_60%)] p-4">
      <Card className="w-full max-w-sm p-7 shadow-2xl shadow-black/50">
        <form className="flex flex-col gap-4" onSubmit={submit} noValidate>
          <Brand large subtitle="MCX · OTR & Peak Margin" />
          <div>
            <h1 className="mt-2 text-lg font-semibold">Sign in</h1>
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
      <p className="mt-4 text-xs text-muted-foreground/70">Order-to-trade ratio and peak margin monitoring for MCX</p>
    </div>
  );
}
