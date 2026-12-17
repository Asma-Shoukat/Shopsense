export function signalsFor(f) {
  const s = [];
  if (f.PageValues > 0)
    s.push("Pages in this session have a positive Page Value (a strong purchase signal in this dataset).");
  else s.push("Page Value is 0 - visitors rarely buy without having seen valuable pages.");
  if (f.ExitRates >= 0.1) s.push("The exit rate is high, which usually means the visitor is about to leave.");
  if (f.BounceRates >= 0.1) s.push("The bounce rate is high - the visitor may not be engaging.");
  if (f.ProductRelated >= 30) s.push("The visitor browsed many product pages.");
  if (f.VisitorType === "Returning_Visitor") s.push("Returning visitor.");
  if (f.VisitorType === "New_Visitor") s.push("New visitor.");
  return s;
}
export default function PredictionResult({ record }) {
  const buy = record.prediction === "Purchase";
  const pct = Math.round(record.probability * 1000) / 10;
  const f = record.input_features;
  return (
    <div className={`card result ${buy ? "result-buy" : "result-no"}`}>
      <div className="result-head">
        <div>
          <div className="muted small">Purchase Intention</div>
          <h2>{buy ? "Likely to Purchase" : "Unlikely to Purchase"}</h2>
        </div>
        <div className="result-pct">{pct}%</div>
      </div>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <p className="muted small">
        Probability of purchase from the trained <strong>{record.model_name}</strong> model. A session is
        labelled <em>Purchase</em> when this is 50% or more.
      </p>

      <h4>Signals in this session</h4>
      <ul className="signals">
        {signalsFor(f).map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>

      <h4>Input summary</h4>
      <dl className="summary-grid">
        <div>
          <dt>Product pages</dt>
          <dd>{f.ProductRelated}</dd>
        </div>
        <div>
          <dt>Admin / Info pages</dt>
          <dd>
            {f.Administrative} / {f.Informational}
          </dd>
        </div>
        <div>
          <dt>Bounce / Exit rate</dt>
          <dd>
            {f.BounceRates} / {f.ExitRates}
          </dd>
        </div>
        <div>
          <dt>Page value</dt>
          <dd>{f.PageValues}</dd>
        </div>
        <div>
          <dt>Month</dt>
          <dd>{f.Month}</dd>
        </div>
        <div>
          <dt>Visitor type</dt>
          <dd>{f.VisitorType.replace("_", " ")}</dd>
        </div>
        <div>
          <dt>Weekend</dt>
          <dd>{f.Weekend ? "Yes" : "No"}</dd>
        </div>
        <div>
          <dt>Saved ID</dt>
          <dd className="mono">{record.id.slice(-8)}</dd>
        </div>
      </dl>
    </div>
  );
}
