"use client";
// RENDERING: CSR - and protected: only role "admin" can load the data (enforced by the API).
import { useCallback, useEffect, useState } from "react";
import ErrorMessage from "@/components/ErrorMessage";
import LoadingSpinner from "@/components/LoadingSpinner";
import StatCard from "@/components/StatCard";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/services/api";
export default function AdminPage() {
  const { user: me } = useAuth();
  const [tab, setTab] = useState("users");
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [preds, setPreds] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [msg, setMsg] = useState("");
  const loadAll = useCallback(async () => {
    try {
      const [s, u, p] = await Promise.all([api.adminStats(), api.adminUsers(), api.adminPredictions(page)]);
      setStats(s);
      setUsers(u.items);
      setPreds(p);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load admin data");
    } finally {
      setLoading(false);
    }
  }, [page]);
  useEffect(() => {
    loadAll();
  }, [loadAll]);
  async function run(action, success) {
    setError("");
    setMsg("");
    setBusy(true);
    try {
      await action();
      setMsg(success);
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Action failed");
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <LoadingSpinner />;
  const info = stats?.model_info;
  const totalPages = preds ? Math.max(1, Math.ceil(preds.total / preds.page_size)) : 1;
  return (
    <div className="stack">
      <div className="page-head">
        <h1 style={{ fontSize: "1.9rem" }}>Admin Dashboard</h1>
        <p className="muted">Manage users, review all predictions and control the model.</p>
      </div>
      <ErrorMessage message={error} />
      <ErrorMessage message={msg} kind="success" />

      <div className="grid grid-4">
        <StatCard label="Users" value={stats?.users ?? 0} hint={`${stats?.admins ?? 0} admin(s)`} />
        <StatCard label="All predictions" value={stats?.predictions ?? 0} tone="purple" />
        <StatCard label="Purchase" value={stats?.purchase ?? 0} tone="green" />
        <StatCard label="No purchase" value={stats?.no_purchase ?? 0} tone="red" />
      </div>

      <div className="tabs">
        {["users", "predictions", "model"].map((t) => (
          <button key={t} className={`tab ${tab === t ? "active" : ""}`} onClick={() => setTab(t)}>
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      {tab === "users" && (
        <section className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Predictions</th>
                <th>Joined</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`pill ${u.role === "admin" ? "pill-admin" : "pill-user"}`}>
                      {u.role}
                    </span>
                  </td>
                  <td>{u.prediction_count}</td>
                  <td>{new Date(u.created_at).toLocaleDateString()}</td>
                  <td>
                    {u.id === me?.id ? (
                      <span className="muted small">(you)</span>
                    ) : (
                      <div className="row">
                        <button
                          className="btn btn-ghost btn-sm"
                          disabled={busy}
                          onClick={() =>
                            run(
                              () => api.adminSetRole(u.id, u.role === "admin" ? "user" : "admin"),
                              `Role updated for ${u.email}.`,
                            )
                          }
                        >
                          Make {u.role === "admin" ? "user" : "admin"}
                        </button>
                        <button
                          className="btn btn-danger btn-sm"
                          disabled={busy}
                          onClick={() =>
                            window.confirm(`Delete ${u.email} and all their predictions?`) &&
                            run(() => api.adminDeleteUser(u.id), "User deleted.")
                          }
                        >
                          Delete
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {tab === "predictions" && preds && (
        <section className="card">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>User</th>
                  <th>When</th>
                  <th>Outcome</th>
                  <th>Probability</th>
                  <th>Visitor</th>
                  <th>Model</th>
                </tr>
              </thead>
              <tbody>
                {preds.items.map((p) => (
                  <tr key={p.id}>
                    <td className="mono">{p.id.slice(-8)}</td>
                    <td>{p.user_email}</td>
                    <td>{new Date(p.created_at).toLocaleString()}</td>
                    <td>
                      <span className={`pill ${p.prediction === "Purchase" ? "pill-buy" : "pill-no"}`}>
                        {p.prediction}
                      </span>
                    </td>
                    <td>{(p.probability * 100).toFixed(1)}%</td>
                    <td>{p.visitor_type}</td>
                    <td>{p.model_name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preds.items.length === 0 && <p className="muted">No predictions yet.</p>}
          <div className="pager">
            <span className="small muted">
              {preds.total} record(s) - page {page} of {totalPages}
            </span>
            <div className="row">
              <button className="btn btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                Previous
              </button>
              <button
                className="btn btn-ghost btn-sm"
                disabled={page >= totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      )}

      {tab === "model" && (
        <section className="card">
          <h3>Model information</h3>
          {stats?.model_ready ? (
            <div className="kv">
              <div>
                <span>Active model</span>
                {info?.best_model_display_name}
              </div>
              <div>
                <span>Trained at</span>
                {info?.trained_at ? new Date(info.trained_at).toLocaleString() : "-"}
              </div>
              <div>
                <span>Training rows</span>
                {info?.train_rows}
              </div>
              <div>
                <span>Test rows</span>
                {info?.test_rows}
              </div>
              <div>
                <span>Selection rule</span>
                {info?.selection_rule}
              </div>
            </div>
          ) : (
            <ErrorMessage message="No trained model is loaded. Run the pipeline on the server." />
          )}
          <div className="row" style={{ marginTop: 18 }}>
            <button
              className="btn btn-ghost"
              disabled={busy}
              onClick={() => run(api.adminReload, "Model reloaded from disk.")}
            >
              Reload model
            </button>
            <button
              className="btn btn-primary"
              disabled={busy}
              onClick={() =>
                window.confirm("Retrain on the server dataset? This takes about a minute.") &&
                run(api.adminRetrain, "Model retrained and reloaded.")
              }
            >
              {busy ? "Working..." : "Retrain model"}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
