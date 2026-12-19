import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  distanceKm,
  routeLengthKm,
  nearestNextRoute,
  untangle,
  planBestRoute,
} from '../src/services/routePlanner.js';

// Points on one straight line (same latitude), 1 unit = 0.01 degrees of longitude
const onLine = (...positions) => positions.map((x) => ({ id: x, lat: 18.5, lng: 73.8 + x * 0.01 }));

// Simple repeatable "random" numbers, so the tests give the same result every run
function randomPoints(count, seed) {
  let value = seed;
  const next = () => {
    value = (value * 16807) % 2147483647;
    return value / 2147483647;
  };
  return Array.from({ length: count }, (_, id) => ({
    id,
    lat: 18.4 + next() * 0.2,
    lng: 73.7 + next() * 0.3,
  }));
}

// Checks every possible order. Only usable for very small lists.
function shortestByBruteForce(stops) {
  if (stops.length <= 1) return routeLengthKm(stops);
  let best = Infinity;
  const permute = (route, remaining) => {
    if (remaining.length === 0) best = Math.min(best, routeLengthKm(route));
    remaining.forEach((stop, i) =>
      permute([...route, stop], [...remaining.slice(0, i), ...remaining.slice(i + 1)]),
    );
  };
  permute([], stops);
  return best;
}

describe('distanceKm', () => {
  it('is 0 for the same point', () => {
    const pune = { lat: 18.5204, lng: 73.8567 };
    assert.equal(distanceKm(pune, pune), 0);
  });

  it('gives about 120 km between Pune and Mumbai', () => {
    const km = distanceKm({ lat: 18.5204, lng: 73.8567 }, { lat: 18.9398, lng: 72.8355 });
    assert.ok(km > 115 && km < 125, `got ${km}`);
  });
});

describe('nearestNextRoute', () => {
  it('always moves to the closest unvisited stop', () => {
    const route = nearestNextRoute(onLine(0, 3, 1, 2), 0);
    assert.deepEqual(
      route.map((s) => s.id),
      [0, 1, 2, 3],
    );
  });
});

describe('untangle (2-opt)', () => {
  it('removes a crossing', () => {
    // Visiting the corners of a box as A -> C -> B -> D makes the path cross itself (an X shape)
    const a = { lat: 18.5, lng: 73.8 };
    const b = { lat: 18.51, lng: 73.8 };
    const c = { lat: 18.51, lng: 73.81 };
    const d = { lat: 18.5, lng: 73.81 };
    const crossed = [a, c, b, d];
    const fixed = untangle(crossed);

    assert.ok(routeLengthKm(fixed) < routeLengthKm(crossed));
    // Going around the edge of the box (no crossing) is at least as good
    assert.ok(routeLengthKm(fixed) <= routeLengthKm([a, b, c, d]) + 1e-9);
  });
});

describe('planBestRoute', () => {
  it('visits stops on a straight line from one end to the other', () => {
    const route = planBestRoute(onLine(4, 0, 3, 1, 2));
    const ids = route.map((s) => s.id);
    assert.ok(JSON.stringify(ids) === '[0,1,2,3,4]' || JSON.stringify(ids) === '[4,3,2,1,0]', `got ${ids}`);
  });

  it('keeps every stop exactly once', () => {
    const stops = randomPoints(12, 7);
    const ids = planBestRoute(stops)
      .map((s) => s.id)
      .sort((x, y) => x - y);
    assert.deepEqual(
      ids,
      stops.map((s) => s.id),
    );
  });

  it('is never longer than the original order', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const stops = randomPoints(10, seed);
      assert.ok(routeLengthKm(planBestRoute(stops)) <= routeLengthKm(stops) + 1e-9);
    }
  });

  it('finds the truly shortest route for small trails (checked against brute force)', () => {
    for (let seed = 1; seed <= 20; seed++) {
      const stops = randomPoints(7, seed);
      const planned = routeLengthKm(planBestRoute(stops));
      assert.ok(Math.abs(planned - shortestByBruteForce(stops)) < 1e-9, `seed ${seed}`);
    }
  });

  it('handles 0 and 1 stops', () => {
    assert.deepEqual(planBestRoute([]), []);
    assert.equal(planBestRoute(onLine(5)).length, 1);
  });
});
