"use client";
// RENDERING: CSR
import { useState } from "react";
import ErrorMessage from "@/components/ErrorMessage";
import LoadingSpinner from "@/components/LoadingSpinner";
import { usePredictions } from "@/hooks/usePredictions";
import { api } from "@/services/api";
const PAGE_SIZE = 8;
export default function HistoryPage() {
  const [searchText, setSearchText] = useState("");
  const [q, setQ] = useState("");
  const [outcome, setOutcome] = useState("all");
  const [page, setPage] = useState(1);
  const { data, loading, error, reload } = usePredictions(q, outcome, page, PAGE_SIZE);
  const [selected, setSelected] = useState(null);
  const [note, setNote] = useState("");
  const [actionMsg, setActionMsg] = useState("");
  const [actionErr, setActionErr] = useState("");
  const totalPages = data ? Math.max(1, Math.ceil(data.total / PAGE_SIZE)) : 1;
  function onSearch(e) {
    e.preventDefault();
    setPage(1);
    setQ(searchText);
  }
  function open(r) {
    setSelected(r);
    setNote(r.note);
    setActionErr("");
  }
  async function saveNote() {
    if (!selected) return;
    try {
      const updated = await api.updateNote(selected.id, note);
      setSelected(updated);
      setActionMsg("Note saved.");
      reload();
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Could not save");
    }
  }
  async function remove(id) {
    if (!window.confirm("Delete this prediction permanently?")) return;
    try {
      await api.deletePrediction(id);
      setSelected(null);
      setActionMsg("Prediction deleted.");
      if (data && data.items.length === 1 && page > 1) setPage(page - 1);
      else reload();
    } catch (e) {
      setActionErr(e instanceof Error ? e.message : "Could not delete");
    }
  }
  return (
    <div className="stack">
      <div className="page-head">
        <h1 style={{ fontSize: "1.9rem" }}>Prediction History</h1>
        <p className="muted">Every prediction you have made. Only you can see these records.</p>
      </div>

      <section className="card">
        <form className="toolbar" onSubmit={onSearch}>
          <input
            className="input"
            placeholder="Search month, visitor type, note, ID..."
            value={searchText}
            onChange={(e) => setSearchText(e.target.value)}
          />
          <select
            className="input"
            style={{ maxWidth: 180 }}
            value={outcome}
            onChange={(e) => {
              setOutcome(e.target.value);
              setPage(1);
            }}
          >
            <option value="all">All outcomes</option>
            <option value="Purchase">Purchase</option>
            <option value="No Purchase">No Purchase</option>
          </select>
          <button className="btn btn-primary btn-sm">Search</button>
          {(q || outcome !== "all") && (
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => {
                setQ("");
                setSearchText("");
                setOutcome("all");
                setPage(1);
              }}
            >
              Clear
            </button>
          )}
        </form>
        <ErrorMessage message={error || actionErr} />
        <ErrorMessage message={actionMsg} kind="success" />

        {loading ? (
          <LoadingSpinner />
        ) : data && data.items.length > 0 ? (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Date / time</th>
                  <th>Outcome</th>
                  <th>Probability</th>
                  <th>Visitor type</th>
                  <th>Product pages</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((r) => (
                  <tr key={r.id}>
                    <td className="mono">{r.id.slice(-8)}</td>
                    <td>{new Date(r.created_at).toLocaleString()}</td>
                    <td>
                      <span className={`pill ${r.prediction === "Purchase" ? "pill-buy" : "pill-no"}`}>
                        {r.prediction}
                      </span>
                    </td>
                    <td>{(r.probability * 100).toFixed(1)}%</td>
                    <td>{r.input_features.VisitorType.replace("_", " ")}</td>
                    <td>{r.input_features.ProductRelated}</td>
                    <td>
                      <div className="row">
                        <button className="btn btn-ghost btn-sm" onClick={() => open(r)}>
                          View / Edit
                        </button>
                        <button className="btn btn-danger btn-sm" onClick={() => remove(r.id)}>
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="muted">No predictions found.</p>
        )}

        {data && data.total > 0 && (
          <div className="pager">
            <span className="small muted">
              {data.total} record(s) - page {page} of {totalPages}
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
        )}
      </section>

      {selected && (
        <div className="modal-backdrop" onClick={() => setSelected(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="row row-between">
              <h2>Prediction details</h2>
              <button className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>
                Close
              </button>
            </div>
            <p>
              <span className={`pill ${selected.prediction === "Purchase" ? "pill-buy" : "pill-no"}`}>
                {selected.prediction}
              </span>{" "}
              <strong>{(selected.probability * 100).toFixed(1)}%</strong> purchase probability -{" "}
              {selected.model_name}
            </p>
            <p className="muted small">
              ID {selected.id} - {new Date(selected.created_at).toLocaleString()}
            </p>
            <div className="kv">
              {Object.entries(selected.input_features).map(([k, v]) => (
                <div key={k}>
                  <span>{k}</span>
                  {String(v)}
                </div>
              ))}
            </div>
            <h4>Your note</h4>
            <input
              className="input"
              maxLength={300}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Test case for demo"
            />
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn btn-primary btn-sm" onClick={saveNote}>
                Save note
              </button>
              <button className="btn btn-danger btn-sm" onClick={() => remove(selected.id)}>
                Delete prediction
              </button>
            </div>
            <p className="muted small" style={{ marginTop: 10 }}>
              Only the note can be edited. The prediction itself comes from the model and is never changed.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
