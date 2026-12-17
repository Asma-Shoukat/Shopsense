"use client";
// RENDERING: CSR - data is fetched in the browser after login.
import { useEffect, useState } from "react";
import Link from "next/link";
import StatCard from "@/components/StatCard";
import ErrorMessage from "@/components/ErrorMessage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { useAuth } from "@/hooks/useAuth";
import { api } from "@/services/api";
export default function DashboardPage() {
  const { user } = useAuth();
  const [summary, setSummary] = useState(null);
  const [metrics, setMetrics] = useState(null);
  const [error, setError] = useState("");
  const [metricsNote, setMetricsNote] = useState("");
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    Promise.all([
      api
        .historySummary()
        .then(setSummary)
        .catch((e) => setError(e.message)),
      api
        .metrics()
        .then(setMetrics)
        .catch((e) => setMetricsNote(e.message)),
    ]).finally(() => setLoading(false));
  }, []);
  if (loading) return <LoadingSpinner />;
  const best = metrics?.models.find((m) => m.model_name === metrics.best_model);
  return (
    <div className="stack">
      <div className="page-head">
        <h1 style={{ fontSize: "1.9rem" }}>Welcome, {user?.name.split(" ")[0]} 👋</h1>
        <p className="muted">Here is an overview of your predictions.</p>
      </div>
      <ErrorMessage message={error} />

      <div className="grid grid-3">
        <StatCard label="Total predictions" value={summary?.total ?? 0} />
        <StatCard label="Purchase" value={summary?.purchase ?? 0} tone="green" hint="Likely to buy" />
        <StatCard label="No purchase" value={summary?.no_purchase ?? 0} tone="red" hint="Unlikely to buy" />
      </div>

      <div className="grid grid-2">
        <section className="card">
          <div className="row row-between">
            <h3>Recent predictions</h3>
            <Link href="/dashboard/history" className="small">
              View all
            </Link>
          </div>
          {summary && summary.recent.length > 0 ? (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>When</th>
                    <th>Outcome</th>
                    <th>Probability</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.recent.map((r) => (
                    <tr key={r.id}>
                      <td>{new Date(r.created_at).toLocaleString()}</td>
                      <td>
                        <span className={`pill ${r.prediction === "Purchase" ? "pill-buy" : "pill-no"}`}>
                          {r.prediction}
                        </span>
                      </td>
                      <td>{(r.probability * 100).toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="muted">No predictions yet. Make your first one!</p>
          )}
        </section>

        <section className="card">
          <h3>Model performance</h3>
          {best ? (
            <>
              <p className="muted small">
                Best model: <strong>{best.display_name}</strong> (evaluated on {metrics?.test_rows} unseen
                sessions)
              </p>
              <div className="grid grid-2">
                <StatCard label="Accuracy" value={`${(best.accuracy * 100).toFixed(1)}%`} />
                <StatCard label="ROC-AUC" value={best.roc_auc.toFixed(3)} tone="purple" />
                <StatCard label="Precision" value={`${(best.precision * 100).toFixed(1)}%`} />
                <StatCard label="Recall" value={`${(best.recall * 100).toFixed(1)}%`} />
              </div>
              <p className="small" style={{ marginTop: 10 }}>
                <Link href="/dashboard/metrics">See full metrics →</Link>
              </p>
            </>
          ) : (
            <p className="muted">{metricsNote || "No metrics available yet."}</p>
          )}
        </section>
      </div>

      <Link href="/dashboard/predict" className="btn btn-primary btn-lg" style={{ alignSelf: "flex-start" }}>
        Open prediction workspace
      </Link>
    </div>
  );
}
