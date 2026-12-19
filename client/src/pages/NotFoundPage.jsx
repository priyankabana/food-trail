import { Link } from 'react-router-dom';

export default function NotFoundPage() {
  return (
    <div className="card empty">
      <h1>🍽️ Nothing on this plate</h1>
      <p className="muted">This page does not exist.</p>
      <Link to="/" className="btn btn-outline">
        Go to my trails
      </Link>
    </div>
  );
}
