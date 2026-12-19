import { useState } from 'react';
import Field from './Field.jsx';
import PlaceSearch from './PlaceSearch.jsx';
import { CATEGORIES, fieldError } from '../utils.js';

const EMPTY_STOP = {
  name: '',
  category: 'Cafe',
  mustTry: '',
  cost: '',
  minutesToSpend: 30,
  opensAt: '',
  closesAt: '',
};

// Form to add a new stop or edit one.
// The location (lat/lng) is kept by the parent page, because the map can change it too.
export default function StopForm({ initial, location, city, onLocationChange, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_STOP, ...initial }));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);
  const isEditing = Boolean(initial);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  function choosePlace(place) {
    setForm({ ...form, name: place.name });
    onLocationChange({ lat: place.lat, lng: place.lng });
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!location) {
      setError({ message: 'Choose where the place is: search for it, or tap the map.', details: [] });
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        name: form.name,
        category: form.category,
        lat: location.lat,
        lng: location.lng,
        mustTry: form.mustTry,
        cost: Number(form.cost) || 0,
        minutesToSpend: Number(form.minutesToSpend) || 30,
        opensAt: form.opensAt,
        closesAt: form.closesAt,
      });
    } catch (err) {
      setError(err);
      setSaving(false);
    }
  }

  return (
    <form className="card form" onSubmit={handleSubmit}>
      <h2>{isEditing ? `Edit ${initial.name}` : 'Add a food spot'}</h2>

      <PlaceSearch city={city} onChoose={choosePlace} />
      <p className={`location-status small ${location ? 'location-set' : ''}`}>
        {location
          ? `📍 Location set (${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}). Tap the map to move it.`
          : '📍 No location yet: search above, or tap the map.'}
      </p>
      {(fieldError(error, 'lat') || fieldError(error, 'lng')) && (
        <p className="field-error">{fieldError(error, 'lat') || fieldError(error, 'lng')}</p>
      )}

      <div className="form-grid">
        <Field label="Name" error={fieldError(error, 'name')}>
          <input name="name" value={form.name} onChange={update} required maxLength={80} />
        </Field>
        <Field label="Type" error={fieldError(error, 'category')}>
          <select name="category" value={form.category} onChange={update}>
            {CATEGORIES.map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </Field>
        <Field label="Opens at" error={fieldError(error, 'opensAt')}>
          <input name="opensAt" type="time" value={form.opensAt} onChange={update} />
        </Field>
        <Field label="Closes at" error={fieldError(error, 'closesAt')}>
          <input name="closesAt" type="time" value={form.closesAt} onChange={update} />
        </Field>
        <Field label="Cost in ₹" error={fieldError(error, 'cost')}>
          <input
            name="cost"
            type="number"
            min="0"
            step="10"
            value={form.cost}
            onChange={update}
            placeholder="0"
          />
        </Field>
        <Field label="Minutes to spend" error={fieldError(error, 'minutesToSpend')}>
          <input
            name="minutesToSpend"
            type="number"
            min="5"
            max="240"
            step="5"
            value={form.minutesToSpend}
            onChange={update}
          />
        </Field>
      </div>
      <Field label="Must try (optional)" error={fieldError(error, 'mustTry')}>
        <input
          name="mustTry"
          value={form.mustTry}
          onChange={update}
          placeholder="e.g. Bun maska"
          maxLength={100}
        />
      </Field>

      {error && !error.details.length && <p className="notice notice-error">{error.message}</p>}

      <div className="form-actions">
        <button type="button" className="btn btn-ghost" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : isEditing ? 'Save changes' : 'Add to trail'}
        </button>
      </div>
    </form>
  );
}
