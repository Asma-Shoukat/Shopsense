"use client";
// RENDERING: CSR
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Navbar from "@/components/Navbar";
import FormInput from "@/components/FormInput";
import ErrorMessage from "@/components/ErrorMessage";
import { useAuth } from "@/hooks/useAuth";
export default function RegisterPage() {
  const { register } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", password: "", confirm: "" });
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: String(v) }));
  function validate() {
    if (form.name.trim().length < 2) return "Please enter your full name.";
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) return "Please enter a valid email address.";
    if (form.password.length < 8) return "Password must be at least 8 characters.";
    if (!/[A-Za-z]/.test(form.password) || !/\d/.test(form.password))
      return "Password must contain a letter and a number.";
    if (form.password !== form.confirm) return "Passwords do not match.";
    return "";
  }
  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    const problem = validate();
    if (problem) return setError(problem);
    setBusy(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      setSuccess("Account created! Redirecting to login...");
      setTimeout(() => router.push("/login"), 1200);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Navbar />
      <div className="auth-wrap">
        <form className="card auth-card" onSubmit={onSubmit} noValidate>
          <h2>Create your account</h2>
          <p className="muted">Start predicting purchase intention.</p>
          <ErrorMessage message={error} />
          <ErrorMessage message={success} kind="success" />
          <FormInput
            label="Full name"
            name="name"
            value={form.name}
            onChange={set("name")}
            autoComplete="name"
          />
          <FormInput
            label="Email"
            name="email"
            type="email"
            value={form.email}
            onChange={set("email")}
            autoComplete="email"
          />
          <FormInput
            label="Password"
            name="password"
            type="password"
            value={form.password}
            onChange={set("password")}
            hint="At least 8 characters, with a letter and a number."
            autoComplete="new-password"
          />
          <FormInput
            label="Confirm password"
            name="confirm"
            type="password"
            value={form.confirm}
            onChange={set("confirm")}
            autoComplete="new-password"
          />
          <button className="btn btn-primary" style={{ width: "100%" }} disabled={busy || !!success}>
            {busy ? "Creating..." : "Register"}
          </button>
          <p className="small muted" style={{ marginTop: 14 }}>
            Already registered? <Link href="/login">Login</Link>
          </p>
        </form>
      </div>
    </>
  );
}
