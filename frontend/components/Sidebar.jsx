"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/hooks/useAuth";
const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/dashboard/predict", label: "Predict" },
  { href: "/dashboard/history", label: "History" },
  { href: "/dashboard/metrics", label: "Model Metrics" },
];
export default function Sidebar({ open, onNavigate }) {
  const pathname = usePathname();
  const { user, logout } = useAuth();
  const all = [...links, ...(user?.role === "admin" ? [{ href: "/admin", label: "Admin" }] : [])];
  return (
    <aside className={`sidebar ${open ? "open" : ""}`}>
      <Link href="/" className="brand" onClick={onNavigate}>
        <span className="brand-mark">S</span> ShopSense
      </Link>
      <nav>
        {all.map((l) => (
          <Link
            key={l.href}
            href={l.href}
            onClick={onNavigate}
            className={pathname === l.href ? "side-link active" : "side-link"}
          >
            {l.label}
          </Link>
        ))}
        <hr />
        <Link href="/documentation" className="side-link" onClick={onNavigate}>
          Documentation
        </Link>
        <Link href="/leaderboard" className="side-link" onClick={onNavigate}>
          Leaderboard
        </Link>
      </nav>
      <div className="side-user">
        <div className="small">
          <strong>{user?.name}</strong>
          <br />
          <span className="muted">{user?.email}</span>
        </div>
        <button className="btn btn-ghost btn-sm" onClick={logout}>
          Log out
        </button>
      </div>
    </aside>
  );
}
