"use client";
import Link from "next/link";
import { useAuth } from "@/hooks/useAuth";
export default function Navbar() {
  const { user, loading, logout } = useAuth();
  return (
    <header className="navbar">
      <div className="container nav-inner">
        <Link href="/" className="brand">
          <span className="brand-mark">S</span> ShopSense
        </Link>
        <nav className="nav-links">
          <Link href="/documentation">Documentation</Link>
          <Link href="/leaderboard">Leaderboard</Link>
          {!loading &&
            (user ? (
              <>
                <Link href="/dashboard" className="btn btn-primary btn-sm">
                  Dashboard
                </Link>
                <button className="btn btn-ghost btn-sm" onClick={logout}>
                  Log out
                </button>
              </>
            ) : (
              <>
                <Link href="/login" className="btn btn-ghost btn-sm">
                  Login
                </Link>
                <Link href="/register" className="btn btn-primary btn-sm">
                  Register
                </Link>
              </>
            ))}
        </nav>
      </div>
    </header>
  );
}
