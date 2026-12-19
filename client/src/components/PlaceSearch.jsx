import { useState } from 'react';
import { api } from '../api.js';

// Search box for real places (through our server, which asks OpenStreetMap).
// It searches on Enter or button click, not on every key press,
// because the free map service does not allow search-as-you-type.
export default function PlaceSearch({ city, onChoose }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [status, setStatus] = useState('idle'); // idle | searching | done | error
  const [message, setMessage] = useState('');

  async function search() {
    const text = query.trim();
    if (text.length < 3) return;
    // Adding the trail's city gives better results: "Kayani Bakery" -> "Kayani Bakery, Pune"
    const fullQuery = city && !text.toLowerCase().includes(city.toLowerCase()) ? `${text}, ${city}` : text;

    setStatus('searching');
    try {
      setResults(await api(`/places/search?q=${encodeURIComponent(fullQuery)}`));
      setStatus('done');
    } catch (err) {
      setMessage(err.message);
      setStatus('error');
    }
  }

  function choose(place) {
    onChoose(place);
    setResults([]);
    setStatus('idle');
  }

  return (
    <div className="place-search">
      <div className="search-row">
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault(); // do not submit the whole stop form
              search();
            }
          }}
          placeholder="Search a place, e.g. Kayani Bakery"
          aria-label="Search for a place"
        />
        <button
          type="button"
          className="btn btn-outline"
          onClick={search}
          disabled={query.trim().length < 3 || status === 'searching'}
        >
          {status === 'searching' ? 'Searching…' : 'Search'}
        </button>
      </div>

      {status === 'error' && <p className="field-error">{message}</p>}
      {status === 'done' && results.length === 0 && (
        <p className="muted small">No places found. Try another name, or tap the map.</p>
      )}
      {results.length > 0 && (
        <ul className="search-results">
          {results.map((place) => (
            <li key={`${place.lat},${place.lng}`}>
              <button type="button" onClick={() => choose(place)}>
                <strong>{place.name}</strong>
                <span className="muted small">{place.address}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
