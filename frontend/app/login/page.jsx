"use client";
// RENDERING: CSR
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import FormInput from "@/components/FormInput";
import ErrorMessage from "@/components/ErrorMessage";
import { useAuth } from "@/hooks/useAuth";
export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!loading && user) router.replace("/dashboard");
  }, [loading, user, router]);
  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    if (!email.trim() || !password) return setError("Please enter your email and password.");
    setBusy(true);
    try {
      await login(email.trim(), password);
      router.replace("/dashboard");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <div className="auth-wrap">
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2>Welcome back</h2>
          <p className="muted">Log in to your ShopSense account.</p>
          <ErrorMessage message={error} />
          <FormInput
            label="Email"
            name="email"
            type="email"
            value={email}
            onChange={(v) => setEmail(String(v))}
            autoComplete="email"
            placeholder="you@example.com"
          />
          <FormInput
            label="Password"
            name="password"
            type="password"
            value={password}
            onChange={(v) => setPassword(String(v))}
            autoComplete="current-password"
          />
          <button className="btn btn-primary" style={{ width: "100%" }} disabled={busy}>
            {busy ? "Signing in..." : "Login"}
          </button>
          <p className="small muted" style={{ marginTop: 14 }}>
            No account? <Link href="/register">Register</Link>
          </p>
        </form>
      </div>
    </>
  );
}
