/** Numbered pagination controls driven by the API pagination object. */
export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.totalPages <= 1) return null;
  const { page, totalPages, total } = pagination;

  const pages = [];
  const windowSize = 5;
  let start = Math.max(1, page - Math.floor(windowSize / 2));
  const end = Math.min(totalPages, start + windowSize - 1);
  start = Math.max(1, end - windowSize + 1);
  for (let i = start; i <= end; i += 1) pages.push(i);

  return (
    <div className="pagination">
      <span className="text-sm text-muted">
        Page {page} of {totalPages} · {total} record{total === 1 ? '' : 's'}
      </span>
      <div className="pages">
        <button type="button" className="page-btn" onClick={() => onPageChange(page - 1)} disabled={!pagination.hasPrev}>
          ‹
        </button>
        {start > 1 && (
          <>
            <button type="button" className="page-btn" onClick={() => onPageChange(1)}>1</button>
            {start > 2 && <span className="text-muted">…</span>}
          </>
        )}
        {pages.map((p) => (
          <button
            type="button"
            key={p}
            className={`page-btn ${p === page ? 'active' : ''}`}
            onClick={() => onPageChange(p)}
          >
            {p}
          </button>
        ))}
        {end < totalPages && (
          <>
            {end < totalPages - 1 && <span className="text-muted">…</span>}
            <button type="button" className="page-btn" onClick={() => onPageChange(totalPages)}>
              {totalPages}
            </button>
          </>
        )}
        <button type="button" className="page-btn" onClick={() => onPageChange(page + 1)} disabled={!pagination.hasNext}>
          ›
        </button>
      </div>
    </div>
  );
}
