import { useEffect } from 'react';

/** Accessible modal: closes on Escape or backdrop click. */
export default function Modal({ open, onClose, title, description, children }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title || 'Dialog'}>
        {title && <h2 className="modal-title">{title}</h2>}
        {description && <p className="modal-desc">{description}</p>}
        {children}
      </div>
    </div>
  );
}
