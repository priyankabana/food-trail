import { CATEGORY_EMOJI, formatMoney } from '../utils.js';

// The stops in visiting order, with travel between them and arrival times.
// schedule[i] is the timing for stops[i] (worked out by the server).
export default function StopList({ stops, schedule, onEdit, onDelete, onToggleVisited }) {
  if (stops.length === 0) {
    return (
      <div className="card empty">
        <p className="muted">No spots yet. Add the first place you want to eat at.</p>
      </div>
    );
  }

  const visitedCount = stops.filter((stop) => stop.visited).length;

  return (
    <section>
      <div className="list-header">
        <h2>Your route</h2>
        <span className="muted small">
          {visitedCount} of {stops.length} visited
        </span>
      </div>

      <ol className="stop-list">
        {stops.map((stop, index) => {
          const entry = schedule[index];
          return (
            <li key={stop._id}>
              {index > 0 && (
                <p className="leg">
                  {entry.legKm} km · about {entry.travelMinutes} min
                </p>
              )}
              <div className={`stop ${stop.visited ? 'stop-visited' : ''}`}>
                <span className="stop-number">{index + 1}</span>
                <div className="stop-body">
                  <div className="stop-title">
                    <strong>
                      {CATEGORY_EMOJI[stop.category]} {stop.name}
                    </strong>
                    <span className="stop-time">
                      {entry.arriveAt}–{entry.leaveAt}
                    </span>
                  </div>
                  <p className="muted small">
                    {stop.mustTry && `Try: ${stop.mustTry} · `}
                    {formatMoney(stop.cost)}
                    {stop.opensAt && stop.closesAt && ` · Open ${stop.opensAt}–${stop.closesAt}`}
                  </p>
                  {entry.note && <p className={`badge badge-${entry.status}`}>{entry.note}</p>}
                  <div className="stop-actions">
                    <label>
                      <input type="checkbox" checked={stop.visited} onChange={() => onToggleVisited(stop)} />
                      Visited
                    </label>
                    <button className="btn btn-ghost btn-small" onClick={() => onEdit(stop)}>
                      Edit
                    </button>
                    <button className="btn btn-ghost btn-small btn-danger" onClick={() => onDelete(stop)}>
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
