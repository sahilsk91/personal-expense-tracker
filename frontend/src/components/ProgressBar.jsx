const COLORS = {
  ok: 'var(--success)',
  warning: 'var(--warning)',
  over: 'var(--danger)',
  none: 'var(--faint)'
};

/** Budget usage bar; colour communicates status at a glance. */
export default function ProgressBar({ percent, status = 'ok' }) {
  const clamped = Math.max(0, Math.min(100, Number(percent) || 0));
  return (
    <div className="progress" role="progressbar" aria-valuenow={Math.round(clamped)} aria-valuemin="0" aria-valuemax="100">
      <div className="progress-fill" style={{ width: `${clamped}%`, background: COLORS[status] || COLORS.ok }} />
    </div>
  );
}
