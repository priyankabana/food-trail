import { Trail, MAX_STOPS } from '../models/Trail.js';
import { ApiError } from '../utils/ApiError.js';
import { planBestRoute, routeLengthKm } from '../services/routePlanner.js';
import { buildSchedule, timingPenalty } from '../services/schedule.js';

const roundKm = (km) => Math.round(km * 10) / 10;

// Loads a trail only if it belongs to the logged-in user.
// Someone else's trail gets "not found" (not "forbidden"), so ids of other users' trails stay hidden.
async function findMyTrail(req) {
  const trail = await Trail.findOne({ _id: req.params.id, user: req.user._id });
  if (!trail) throw new ApiError(404, 'Trail not found');
  return trail;
}

function findStop(trail, stopId) {
  const stop = trail.stops.id(stopId);
  if (!stop) throw new ApiError(404, 'Stop not found');
  return stop;
}

// The trail plus what the screen shows: total distance, cost and the timeline.
function withSummary(trail) {
  const totalCost = trail.stops.reduce((sum, stop) => sum + stop.cost, 0);
  return {
    ...trail.toJSON(),
    summary: {
      totalKm: roundKm(routeLengthKm(trail.stops)),
      totalCost,
      overBudget: trail.budget > 0 && totalCost > trail.budget,
      schedule: buildSchedule(trail.stops, trail),
    },
  };
}

// GET /api/trails
export async function listTrails(req, res) {
  // Newest first. If two trails changed in the same millisecond, the newer one (higher _id) still comes first.
  const trails = await Trail.find({ user: req.user._id }).sort({ updatedAt: -1, _id: -1 });
  res.json(
    trails.map((trail) => ({
      _id: trail._id,
      title: trail.title,
      city: trail.city,
      stopCount: trail.stops.length,
      visitedCount: trail.stops.filter((stop) => stop.visited).length,
      totalKm: roundKm(routeLengthKm(trail.stops)),
      isPlanned: Boolean(trail.plan),
      updatedAt: trail.updatedAt,
    })),
  );
}

// POST /api/trails
export async function createTrail(req, res) {
  const trail = await Trail.create({ ...req.body, user: req.user._id });
  res.status(201).json(withSummary(trail));
}

// GET /api/trails/:id
export async function getTrail(req, res) {
  res.json(withSummary(await findMyTrail(req)));
}

// PATCH /api/trails/:id
export async function updateTrail(req, res) {
  const trail = await findMyTrail(req);
  trail.set(req.body);
  await trail.save();
  res.json(withSummary(trail));
}

// DELETE /api/trails/:id
export async function deleteTrail(req, res) {
  const trail = await findMyTrail(req);
  await trail.deleteOne();
  res.status(204).end();
}

const COPY_SUFFIX = ' (copy)';
const MAX_TITLE_LENGTH = 60; // same limit as the Trail model

// POST /api/trails/:id/duplicate
// Copies one of my trails: same settings and stops, every stop not visited, no plan.
export async function duplicateTrail(req, res) {
  const original = await findMyTrail(req);
  const baseTitle = original.title.slice(0, MAX_TITLE_LENGTH - COPY_SUFFIX.length).trimEnd();

  const copy = await Trail.create({
    user: req.user._id,
    title: baseTitle + COPY_SUFFIX,
    city: original.city,
    startTime: original.startTime,
    travelMode: original.travelMode,
    budget: original.budget,
    // Without _id, so the copied stops get their own ids
    stops: original.stops.map((stop) => {
      const fields = stop.toObject();
      delete fields._id;
      return { ...fields, visited: false };
    }),
    plan: null,
  });
  res.status(201).json(withSummary(copy));
}

// POST /api/trails/:id/stops
export async function addStop(req, res) {
  const trail = await findMyTrail(req);
  if (trail.stops.length >= MAX_STOPS) {
    throw new ApiError(400, `A trail can have at most ${MAX_STOPS} stops`);
  }
  trail.stops.push(req.body);
  trail.plan = null; // the old plan does not include the new stop
  await trail.save();
  res.status(201).json(withSummary(trail));
}

// PATCH /api/trails/:id/stops/:stopId
export async function updateStop(req, res) {
  const trail = await findMyTrail(req);
  const stop = findStop(trail, req.params.stopId);
  stop.set(req.body);
  if (stop.isModified('lat') || stop.isModified('lng')) trail.plan = null; // the place moved
  await trail.save();
  res.json(withSummary(trail));
}

// DELETE /api/trails/:id/stops/:stopId
export async function deleteStop(req, res) {
  const trail = await findMyTrail(req);
  findStop(trail, req.params.stopId).deleteOne();
  trail.plan = null;
  await trail.save();
  res.json(withSummary(trail));
}

// POST /api/trails/:id/plan
// Puts the stops in the shortest order we can find and saves that order.
export async function planRoute(req, res) {
  const trail = await findMyTrail(req);
  if (trail.stops.length < 2) {
    throw new ApiError(400, 'Add at least 2 stops to plan a route');
  }

  const kmBefore = routeLengthKm(trail.stops);
  const shortest = planBestRoute(trail.stops);

  // A route and its reverse are equally long, so we pick the direction
  // that fits the opening hours better (fewer closed places, less waiting).
  const reversed = [...shortest].reverse();
  const bestOrder = timingPenalty(reversed, trail) < timingPenalty(shortest, trail) ? reversed : shortest;

  trail.stops = bestOrder.map((stop) => stop.toObject());
  trail.plan = {
    kmBefore: roundKm(kmBefore),
    kmAfter: roundKm(routeLengthKm(bestOrder)),
    plannedAt: new Date(),
  };
  await trail.save();
  res.json(withSummary(trail));
}
