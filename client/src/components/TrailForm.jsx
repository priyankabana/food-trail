import { useState } from 'react';
import Field from './Field.jsx';
import { TRAVEL_MODES, fieldError } from '../utils.js';

const EMPTY_TRAIL = { title: '', city: '', startTime: '10:00', travelMode: 'scooter', budget: '' };

// Used for both creating a trail and editing its settings.
export default function TrailForm({ initial, submitLabel, onSubmit, onCancel }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_TRAIL, ...initial, budget: initial?.budget || '' }));
  const [error, setError] = useState(null);
  const [saving, setSaving] = useState(false);

  const update = (event) => setForm({ ...form, [event.target.name]: event.target.value });

  async function handleSubmit(event) {
    event.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await onSubmit({
        title: form.title,
        city: form.city,
        startTime: form.startTime,
        travelMode: form.travelMode,
        budget: Number(form.budget) || 0,
      });
    } catch (err) {
      setError(err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="form" onSubmit={handleSubmit}>
      <Field label="Trail name" error={fieldError(error, 'title')}>
        <input
          name="title"
          value={form.title}
          onChange={update}
          placeholder="e.g. Sunday food walk"
          required
          maxLength={60}
        />
      </Field>
      <div className="form-grid">
        <Field label="City" error={fieldError(error, 'city')}>
          <input name="city" value={form.city} onChange={update} placeholder="e.g. Pune" maxLength={60} />
        </Field>
        <Field label="Start time" error={fieldError(error, 'startTime')}>
          <input name="startTime" type="time" value={form.startTime} onChange={update} required />
        </Field>
        <Field label="Getting around" error={fieldError(error, 'travelMode')}>
          <select name="travelMode" value={form.travelMode} onChange={update}>
            {Object.entries(TRAVEL_MODES).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Budget in ₹ (optional)" error={fieldError(error, 'budget')}>
          <input
            name="budget"
            type="number"
            min="0"
            step="50"
            value={form.budget}
            onChange={update}
            placeholder="e.g. 1500"
          />
        </Field>
      </div>
      {error && !error.details.length && <p className="notice notice-error">{error.message}</p>}
      <div className="form-actions">
        {onCancel && (
          <button type="button" className="btn btn-ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button className="btn btn-primary" disabled={saving}>
          {saving ? 'Saving…' : submitLabel}
        </button>
      </div>
    </form>
  );
}
