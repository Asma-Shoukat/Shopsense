"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useAuth } from "@/hooks/useAuth";
/** Layout for every logged-in page. Redirects to /login when there is no user. */
export default function DashboardShell({ children, adminOnly = false }) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!loading && !user) router.replace("/login");
  }, [loading, user, router]);
  if (loading || !user) return <LoadingSpinner label="Checking your session..." />;
  return (
    <div className="shell">
      <Sidebar open={open} onNavigate={() => setOpen(false)} />
      <div className="shell-main">
        <div className="topbar">
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setOpen((o) => !o)}
            aria-label="Toggle menu"
          >
            Menu
          </button>
          <span className="brand-text">ShopSense</span>
        </div>
        <main className="content">
          {adminOnly && user.role !== "admin" ? (
            <div className="card">
              <h2>Access denied (403)</h2>
              <p>Only administrators can open this page.</p>
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
