import { Link } from 'react-router-dom';
import useDocumentTitle from '../hooks/useDocumentTitle.js';

export default function NotFoundPage() {
  useDocumentTitle('Page not found');
  return (
    <div className="not-found">
      <div>
        <div className="code">404</div>
        <h1 style={{ marginTop: 8 }}>Page not found</h1>
        <p className="text-muted mt-1">The page you are looking for does not exist or has moved.</p>
        <Link to="/" className="btn btn-primary mt-3">Back to home</Link>
      </div>
    </div>
  );
}
