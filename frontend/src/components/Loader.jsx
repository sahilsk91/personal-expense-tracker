export function Spinner({ size = '' }) {
  return <div className={`spinner ${size === 'lg' ? 'spinner-lg' : ''}`} role="status" aria-label="Loading" />;
}

export function PageLoader({ label = 'Loading…' }) {
  return (
    <div className="page-loader">
      <Spinner size="lg" />
      <p className="text-sm">{label}</p>
    </div>
  );
}

export function InlineLoader({ label = 'Loading…' }) {
  return (
    <div className="row" style={{ justifyContent: 'center', padding: '28px' }}>
      <Spinner />
      <span className="text-sm text-muted">{label}</span>
    </div>
  );
}

export default Spinner;
