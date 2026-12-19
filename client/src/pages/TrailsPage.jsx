import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import TrailForm from '../components/TrailForm.jsx';

export default function TrailsPage() {
  const [trails, setTrails] = useState(null); // null while loading
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    api('/trails')
      .then(setTrails)
      .catch((err) => setError(err.message));
  }, []);

  async function createTrail(values) {
    const trail = await api('/trails', { method: 'POST', body: values });
    navigate(`/trails/${trail._id}`);
  }

  async function deleteTrail(trail) {
    if (!window.confirm(`Delete "${trail.title}"? This cannot be undone.`)) return;
    try {
      await api(`/trails/${trail._id}`, { method: 'DELETE' });
      setTrails(trails.filter((t) => t._id !== trail._id));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>My trails</h1>
          <p className="muted">A trail is a list of food spots for one outing.</p>
        </div>
        {!showForm && (
          <button className="btn btn-primary" onClick={() => setShowForm(true)}>
            + New trail
          </button>
        )}
      </div>

      {showForm && (
        <div className="card new-trail">
          <h2>New trail</h2>
          <TrailForm submitLabel="Create trail" onSubmit={createTrail} onCancel={() => setShowForm(false)} />
        </div>
      )}

      {error && <p className="notice notice-error">{error}</p>}
      {trails === null && !error && <p className="muted">Loading your trails…</p>}

      {trails?.length === 0 && !showForm && (
        <div className="card empty">
          <h2>No trails yet</h2>
          <p className="muted">Create your first trail and add the places you want to eat at.</p>
        </div>
      )}

      <div className="trail-grid">
        {trails?.map((trail) => (
          <article key={trail._id} className="card trail-card">
            <Link to={`/trails/${trail._id}`} className="trail-card-link">
              <h3>{trail.title}</h3>
              <p className="muted small">
                {trail.city || 'Anywhere'} · {trail.stopCount} {trail.stopCount === 1 ? 'spot' : 'spots'} ·{' '}
                {trail.totalKm} km
              </p>
              <div className="progress" title="Places visited">
                <div
                  style={{ width: `${trail.stopCount ? (trail.visitedCount / trail.stopCount) * 100 : 0}%` }}
                />
              </div>
              <p className="small">
                {trail.visitedCount} of {trail.stopCount} visited
                {trail.isPlanned && <span className="badge badge-green">Route planned</span>}
              </p>
            </Link>
            <button className="btn btn-ghost btn-small btn-danger" onClick={() => deleteTrail(trail)}>
              Delete
            </button>
          </article>
        ))}
      </div>
    </>
  );
}
