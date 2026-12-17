export default function ChartCard({ title, description, children }) {
  return (
    <section className="card chart-card">
      <h3>{title}</h3>
      {description && <p className="muted small">{description}</p>}
      <div className="chart-body">{children}</div>
    </section>
  );
}
