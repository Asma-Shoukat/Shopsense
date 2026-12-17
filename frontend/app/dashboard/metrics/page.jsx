"use client";
// RENDERING: CSR
import { useEffect, useState } from "react";
import { Bar, Line } from "react-chartjs-2";
import "@/components/chartSetup";
import ChartCard from "@/components/ChartCard";
import ErrorMessage from "@/components/ErrorMessage";
import LoadingSpinner from "@/components/LoadingSpinner";
import StatCard from "@/components/StatCard";
import { api } from "@/services/api";
const COLORS = ["#4f46e5", "#0d9488", "#f59e0b", "#dc2626"];
const pct = (x) => `${(x * 100).toFixed(1)}%`;
export default function MetricsPage() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [chosen, setChosen] = useState("");
  useEffect(() => {
    api
      .metrics()
      .then((d) => {
        setData(d);
        setChosen(d.best_model);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);
  if (loading) return <LoadingSpinner />;
  if (!data) return <ErrorMessage message={error || "No metrics available."} />;
  const m = data.models.find((x) => x.model_name === chosen) ?? data.models[0];
  const [[tn, fp], [fn, tp]] = m.confusion_matrix;
  return (
    <div className="stack">
      <div className="page-head">
        <h1 style={{ fontSize: "1.9rem" }}>Model Metrics</h1>
        <p className="muted">
          Measured on {data.test_rows} sessions the model never saw during training. Best model:{" "}
          <strong>{data.models.find((x) => x.model_name === data.best_model)?.display_name}</strong>.
        </p>
      </div>

      <div className="tabs">
        {data.models.map((x) => (
          <button
            key={x.model_name}
            className={`tab ${x.model_name === m.model_name ? "active" : ""}`}
            onClick={() => setChosen(x.model_name)}
          >
            {x.display_name}
            {x.model_name === data.best_model ? " ★" : ""}
          </button>
        ))}
      </div>

      <div className="grid grid-4">
        <StatCard label="Accuracy" value={pct(m.accuracy)} hint="Overall correct predictions" />
        <StatCard
          label="Precision"
          value={pct(m.precision)}
          tone="green"
          hint="Of predicted buyers, how many bought"
        />
        <StatCard
          label="Recall"
          value={pct(m.recall)}
          tone="purple"
          hint="Of real buyers, how many we found"
        />
        <StatCard
          label="F1-score"
          value={pct(m.f1_score)}
          tone="red"
          hint="Balance of precision and recall"
        />
      </div>

      <div className="grid grid-2">
        <ChartCard
          title={`Confusion matrix - ${m.display_name}`}
          description="Rows are what really happened, columns are what the model predicted."
        >
          <div className="cm">
            <div />
            <div className="h">
              Predicted
              <br />
              No Purchase
            </div>
            <div className="h">
              Predicted
              <br />
              Purchase
            </div>
            <div className="h">
              Actual
              <br />
              No Purchase
            </div>
            <div className="cell cell-good">
              <b>{tn}</b>
              <span>True negative</span>
            </div>
            <div className="cell cell-bad">
              <b>{fp}</b>
              <span>False positive</span>
            </div>
            <div className="h">
              Actual
              <br />
              Purchase
            </div>
            <div className="cell cell-bad">
              <b>{fn}</b>
              <span>False negative</span>
            </div>
            <div className="cell cell-good">
              <b>{tp}</b>
              <span>True positive</span>
            </div>
          </div>
        </ChartCard>

        <ChartCard
          title="ROC curve"
          description={`The closer to the top-left corner, the better. ROC-AUC: ${data.models.map((x) => `${x.display_name} ${x.roc_auc.toFixed(3)}`).join(" | ")}`}
        >
          <Line
            data={{
              datasets: [
                ...data.models.map((x, i) => ({
                  label: x.display_name,
                  data: x.roc_curve.fpr.map((f, j) => ({ x: f, y: x.roc_curve.tpr[j] })),
                  borderColor: COLORS[i % COLORS.length],
                  backgroundColor: COLORS[i % COLORS.length],
                  pointRadius: 0,
                  borderWidth: 2,
                  tension: 0,
                })),
                {
                  label: "Random guess",
                  data: [
                    { x: 0, y: 0 },
                    { x: 1, y: 1 },
                  ],
                  borderColor: "#94a3b8",
                  borderDash: [6, 6],
                  pointRadius: 0,
                  borderWidth: 1,
                },
              ],
            }}
            options={{
              responsive: true,
              scales: {
                x: { type: "linear", min: 0, max: 1, title: { display: true, text: "False positive rate" } },
                y: { type: "linear", min: 0, max: 1, title: { display: true, text: "True positive rate" } },
              },
            }}
          />
        </ChartCard>
      </div>

      <ChartCard
        title="Model comparison"
        description="Accuracy, precision, recall and F1 for each trained model."
      >
        <Bar
          data={{
            labels: ["Accuracy", "Precision", "Recall", "F1-score", "ROC-AUC"],
            datasets: data.models.map((x, i) => ({
              label: x.display_name,
              data: [x.accuracy, x.precision, x.recall, x.f1_score, x.roc_auc],
              backgroundColor: COLORS[i % COLORS.length],
            })),
          }}
          options={{ responsive: true, scales: { y: { min: 0, max: 1 } } }}
        />
      </ChartCard>

      <section className="card">
        <h3>What do these numbers mean?</h3>
        <dl className="explain">
          <dt>Accuracy</dt>
          <dd>
            Out of all sessions, the share predicted correctly. Because most visitors do not buy, a high
            accuracy alone can be misleading.
          </dd>
          <dt>Precision</dt>
          <dd>When the model says &quot;will purchase&quot;, how often it is right.</dd>
          <dt>Recall</dt>
          <dd>Out of the visitors who really purchased, how many the model managed to find.</dd>
          <dt>F1-score</dt>
          <dd>One number that balances precision and recall.</dd>
          <dt>Confusion matrix</dt>
          <dd>Counts of correct and wrong predictions: true/false positives and negatives.</dd>
          <dt>ROC curve &amp; AUC</dt>
          <dd>
            Shows how well the model separates buyers from non-buyers at every threshold. 0.5 is guessing, 1.0
            is perfect.
          </dd>
        </dl>
      </section>
    </div>
  );
}
