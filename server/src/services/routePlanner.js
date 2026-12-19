// Finds a short order to visit a list of stops.
// A stop only needs { lat, lng } here.

const EARTH_RADIUS_KM = 6371;
const toRadians = (degrees) => (degrees * Math.PI) / 180;

// Straight-line distance between two points on Earth, in km (the "haversine" formula).
export function distanceKm(a, b) {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(a.lat)) * Math.cos(toRadians(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(h));
}

// Total distance of visiting the stops in this exact order.
export function routeLengthKm(stops) {
  let total = 0;
  for (let i = 1; i < stops.length; i++) {
    total += distanceKm(stops[i - 1], stops[i]);
  }
  return total;
}

// Step 1, "nearest next": start at one stop, then always go to the closest stop not visited yet.
export function nearestNextRoute(stops, startIndex = 0) {
  const remaining = [...stops];
  const route = remaining.splice(startIndex, 1);

  while (remaining.length > 0) {
    const current = route[route.length - 1];
    let closest = 0;
    for (let i = 1; i < remaining.length; i++) {
      if (distanceKm(current, remaining[i]) < distanceKm(current, remaining[closest])) {
        closest = i;
      }
    }
    route.push(remaining.splice(closest, 1)[0]);
  }
  return route;
}

// Step 2, "untangle": try reversing every part of the route.
// If reversing a part makes the whole trip shorter (this removes a crossing), keep it.
// Repeat until no reversal helps. This is known as the 2-opt method.
export function untangle(route) {
  let best = [...route];
  let improved = true;

  while (improved) {
    improved = false;
    for (let i = 0; i < best.length - 1; i++) {
      for (let j = i + 1; j < best.length; j++) {
        const candidate = [
          ...best.slice(0, i),
          ...best.slice(i, j + 1).reverse(),
          ...best.slice(j + 1),
        ];
        // The tiny 1e-9 stops endless loops caused by rounding noise
        if (routeLengthKm(candidate) < routeLengthKm(best) - 1e-9) {
          best = candidate;
          improved = true;
        }
      }
    }
  }
  return best;
}

// Builds several routes and keeps the shortest:
//  - the user's own order, untangled (so the result is never worse than what they had)
//  - "nearest next" starting from every stop, each untangled
// With at most 15 stops this takes a few milliseconds.
export function planBestRoute(stops) {
  const candidates = [untangle(stops)];
  for (let start = 0; start < stops.length; start++) {
    candidates.push(untangle(nearestNextRoute(stops, start)));
  }
  return candidates.reduce((best, route) =>
    routeLengthKm(route) < routeLengthKm(best) ? route : best,
  );
}
