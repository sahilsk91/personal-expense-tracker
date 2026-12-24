/** Card wrapper that keeps charts consistently framed and responsive. */
export default function ChartCard({ title, subtitle, actions, children, className = '' }) {
  return (
    <div className={`card card-pad ${className}`}>
      <div className="card-header">
        <div>
          <h3 className="card-title">{title}</h3>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
        {actions}
      </div>
      {children}
    </div>
  );
}
