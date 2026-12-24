/** Summary tile used across the dashboard, analytics and budget pages. */
export default function StatCard({ icon, label, value, sub, tint = 'var(--primary-soft)', valueColor }) {
  return (
    <div className="card stat-card card-hover">
      <div className="stat-icon" style={{ background: tint }} aria-hidden="true">
        {icon}
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value" style={valueColor ? { color: valueColor } : undefined}>
        {value}
      </div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}
