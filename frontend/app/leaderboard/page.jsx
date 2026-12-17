// RENDERING: ISR - the page is generated as static HTML and Next.js re-generates it
// in the background at most once every 60 seconds (see `revalidate`).
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import { API_URL } from "@/services/api";
export const revalidate = 60;
async function getLeaderboard() {
  try {
    const res = await fetch(`${API_URL}/public/leaderboard`, { next: { revalidate: 60 } });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null; // backend not running (e.g. during build)
  }
}
export default async function LeaderboardPage() {
  const data = await getLeaderboard();
  return (
    <>
      <Navbar />
      <div className="container" style={{ padding: "36px 20px" }}>
        <h1 style={{ fontSize: "2rem" }}>Model Leaderboard</h1>
        <p className="muted">
          Public performance of the ShopSense models, ranked by ROC-AUC. Updated automatically (ISR, every 60
          s).
        </p>
        {!data ? (
          <div className="alert alert-info">
            The leaderboard is not available yet. Start the backend and train the model, then reload this page
            in a minute.
          </div>
        ) : (
          <>
            <div className="card" style={{ marginBottom: 16 }}>
              <p style={{ margin: 0 }}>
                Dataset: <strong>{data.dataset}</strong> - evaluated on {data.test_rows} unseen sessions.
                Predictions made on ShopSense so far: <strong>{data.total_predictions_made}</strong>.
              </p>
              <p className="muted small" style={{ margin: "6px 0 0" }}>
                Page generated from data dated {new Date(data.generated_at).toUTCString()}.
              </p>
            </div>
            <div className="card table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Rank</th>
                    <th>Model</th>
                    <th>Accuracy</th>
                    <th>Precision</th>
                    <th>Recall</th>
                    <th>F1</th>
                    <th>ROC-AUC</th>
                  </tr>
                </thead>
                <tbody>
                  {data.models.map((m, i) => (
                    <tr key={m.model_name}>
                      <td>{i + 1}</td>
                      <td>
                        <strong>{m.display_name}</strong>
                        {m.model_name === data.best_model && (
                          <span className="pill pill-buy" style={{ marginLeft: 8 }}>
                            In production
                          </span>
                        )}
                      </td>
                      <td>{(m.accuracy * 100).toFixed(1)}%</td>
                      <td>{(m.precision * 100).toFixed(1)}%</td>
                      <td>{(m.recall * 100).toFixed(1)}%</td>
                      <td>{(m.f1_score * 100).toFixed(1)}%</td>
                      <td>
                        <strong>{m.roc_auc.toFixed(3)}</strong>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      <Footer />
    </>
  );
}
