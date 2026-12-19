import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { TRAVEL_MODES } from '../utils.js';
import TrailForm from '../components/TrailForm.jsx';
import TrailSummary from '../components/TrailSummary.jsx';
import StopForm from '../components/StopForm.jsx';
import StopList from '../components/StopList.jsx';
import TrailMap from '../components/TrailMap.jsx';

export default function TrailPage() {
  const { id } = useParams();
  const [trail, setTrail] = useState(null);
  const [loadError, setLoadError] = useState('');
  const [notice, setNotice] = useState(null); // { type: 'success' | 'error', text }
  const [planning, setPlanning] = useState(false);
  const [previousRoute, setPreviousRoute] = useState(null); // the route before planning
  const [editingSettings, setEditingSettings] = useState(false);
  const [stopForm, setStopForm] = useState(null); // null = closed, 'new', or the stop being edited
  const [newLocation, setNewLocation] = useState(null); // location picked for the stop form

  useEffect(() => {
    api(`/trails/${id}`)
      .then(setTrail)
      .catch((err) => setLoadError(err.message));
  }, [id]);

  // Hide the notice after 5 seconds
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  if (loadError) {
    return (
      <div className="card empty">
        <h2>Could not open this trail</h2>
        <p className="muted">{loadError}</p>
        <Link to="/" className="btn btn-outline">
          Back to my trails
        </Link>
      </div>
    );
  }
  if (!trail) return <p className="muted">Loading trail…</p>;

  // Runs a request that returns the updated trail, then shows it (or shows the error)
  async function save(request, successText) {
    try {
      setTrail(await request());
      if (successText) setNotice({ type: 'success', text: successText });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    }
  }

  async function planRoute() {
    setPlanning(true);
    try {
      const planned = await api(`/trails/${id}/plan`, { method: 'POST' });
      setPreviousRoute(trail.stops.map((stop) => [stop.lat, stop.lng]));
      setTrail(planned);
      const savedKm = planned.plan.kmBefore - planned.plan.kmAfter;
      setNotice({
        type: 'success',
        text:
          savedKm > 0.05
            ? `Route planned! You save ${savedKm.toFixed(1)} km.`
            : 'Your order was already the shortest.',
      });
    } catch (err) {
      setNotice({ type: 'error', text: err.message });
    } finally {
      setPlanning(false);
    }
  }

  async function saveSettings(values) {
    setTrail(await api(`/trails/${id}`, { method: 'PATCH', body: values }));
    setEditingSettings(false);
  }

  function openStopForm(stop) {
    setStopForm(stop);
    setNewLocation(stop === 'new' ? null : { lat: stop.lat, lng: stop.lng });
  }

  function closeStopForm() {
    setStopForm(null);
    setNewLocation(null);
  }

  async function saveStop(values) {
    const isNew = stopForm === 'new';
    const path = isNew ? `/trails/${id}/stops` : `/trails/${id}/stops/${stopForm._id}`;
    setTrail(await api(path, { method: isNew ? 'POST' : 'PATCH', body: values }));
    setPreviousRoute(null);
    closeStopForm();
    setNotice({
      type: 'success',
      text: isNew ? `${values.name} added to your trail` : `${values.name} updated`,
    });
  }

  function toggleVisited(stop) {
    save(() => api(`/trails/${id}/stops/${stop._id}`, { method: 'PATCH', body: { visited: !stop.visited } }));
  }

  function deleteStop(stop) {
    if (!window.confirm(`Remove ${stop.name} from this trail?`)) return;
    setPreviousRoute(null);
    save(() => api(`/trails/${id}/stops/${stop._id}`, { method: 'DELETE' }), `${stop.name} removed`);
  }

  return (
    <div className="trail-page">
      <section className="trail-panel">
        <Link to="/" className="back-link">
          ← My trails
        </Link>

        {editingSettings ? (
          <div className="card">
            <h2>Trail settings</h2>
            <TrailForm
              initial={trail}
              submitLabel="Save settings"
              onSubmit={saveSettings}
              onCancel={() => setEditingSettings(false)}
            />
          </div>
        ) : (
          <div className="trail-header">
            <div>
              <h1>{trail.title}</h1>
              <p className="muted">
                {trail.city && `${trail.city} · `}Starts {trail.startTime} · {TRAVEL_MODES[trail.travelMode]}
              </p>
            </div>
            <button className="btn btn-outline btn-small" onClick={() => setEditingSettings(true)}>
              Edit
            </button>
          </div>
        )}

        {notice && <p className={`notice notice-${notice.type}`}>{notice.text}</p>}

        <TrailSummary trail={trail} planning={planning} onPlan={planRoute} />

        {stopForm ? (
          <StopForm
            key={stopForm === 'new' ? 'new' : stopForm._id}
            initial={stopForm === 'new' ? null : stopForm}
            location={newLocation}
            city={trail.city}
            onLocationChange={setNewLocation}
            onSubmit={saveStop}
            onCancel={closeStopForm}
          />
        ) : (
          <button className="btn btn-outline btn-wide" onClick={() => openStopForm('new')}>
            + Add a food spot
          </button>
        )}

        <StopList
          stops={trail.stops}
          schedule={trail.summary.schedule}
          onEdit={openStopForm}
          onDelete={deleteStop}
          onToggleVisited={toggleVisited}
        />
      </section>

      <section className="trail-map">
        <TrailMap
          stops={trail.stops}
          previousRoute={previousRoute}
          newLocation={newLocation}
          onPick={stopForm ? setNewLocation : null}
        />
      </section>
    </div>
  );
}
