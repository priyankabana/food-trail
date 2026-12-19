import { searchPlaces } from '../services/placeSearch.js';
import { ApiError } from '../utils/ApiError.js';

// GET /api/places/search?q=vaishali pune
export async function search(req, res) {
  const query = String(req.query.q ?? '').trim();
  if (query.length < 3 || query.length > 100) {
    throw new ApiError(400, 'Type between 3 and 100 characters to search');
  }
  res.json(await searchPlaces(query));
}
