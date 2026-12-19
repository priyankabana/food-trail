import { ApiError } from '../utils/ApiError.js';

// Finds places by name using OpenStreetMap's free Nominatim service.
// Their usage rules: identify the app, at most 1 request per second, cache results.
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/search';
const cache = new Map();
let lastRequestAt = 0;

export async function searchPlaces(query) {
  const key = query.toLowerCase();
  if (cache.has(key)) return cache.get(key);

  // Wait if the previous request was less than 1 second ago
  const waitMs = lastRequestAt + 1000 - Date.now();
  if (waitMs > 0) await new Promise((resolve) => setTimeout(resolve, waitMs));
  lastRequestAt = Date.now();

  const url = `${NOMINATIM_URL}?${new URLSearchParams({ q: query, format: 'jsonv2', limit: '5' })}`;
  let response;
  try {
    response = await fetch(url, {
      headers: { 'User-Agent': 'FoodTrail/1.0 (open-source student project)' },
      signal: AbortSignal.timeout(6000),
    });
  } catch {
    throw new ApiError(502, 'Place search is not reachable right now. You can tap the map instead');
  }
  if (!response.ok) {
    throw new ApiError(502, 'Place search failed. You can tap the map instead');
  }

  const places = (await response.json()).map((place) => ({
    name: place.name || place.display_name.split(',')[0],
    address: place.display_name,
    lat: Number(place.lat),
    lng: Number(place.lon),
  }));

  if (cache.size >= 200) cache.delete(cache.keys().next().value); // keep the cache small
  cache.set(key, places);
  return places;
}
