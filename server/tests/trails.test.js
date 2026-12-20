import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app, startDb, stopDb, clearDb, signUp } from './helpers.js';
import { Trail } from '../src/models/Trail.js';

// Four places in a deliberately zig-zag order (west, east, west, east)
const ZIGZAG = [
  { name: 'West 1', lat: 18.52, lng: 73.84 },
  { name: 'East 1', lat: 18.52, lng: 73.88 },
  { name: 'West 2', lat: 18.521, lng: 73.841 },
  { name: 'East 2', lat: 18.521, lng: 73.881 },
];

describe('Trails API', () => {
  let auth;

  before(startDb);
  after(stopDb);
  beforeEach(async () => {
    await clearDb();
    auth = await signUp();
  });

  const createTrail = (body = { title: 'Pune food day', city: 'Pune' }) =>
    request(app).post('/api/trails').set('Authorization', auth).send(body);

  const addStop = (trailId, stop) =>
    request(app).post(`/api/trails/${trailId}/stops`).set('Authorization', auth).send(stop);

  async function trailWithStops(stops = ZIGZAG) {
    const { body } = await createTrail();
    for (const stop of stops) await addStop(body._id, stop);
    return body._id;
  }

  it('needs a login', async () => {
    const res = await request(app).get('/api/trails');
    assert.equal(res.status, 401);
  });

  it('creates a trail with default settings and lists it', async () => {
    const created = await createTrail();
    assert.equal(created.status, 201);
    assert.equal(created.body.travelMode, 'scooter');
    assert.equal(created.body.startTime, '10:00');

    const list = await request(app).get('/api/trails').set('Authorization', auth);
    assert.equal(list.body.length, 1);
    assert.equal(list.body[0].title, 'Pune food day');
  });

  it('validates trail fields', async () => {
    const res = await createTrail({ title: '', startTime: '9am', budget: -5, travelMode: 'rocket' });
    assert.equal(res.status, 400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    assert.deepEqual(fields, ['budget', 'startTime', 'title', 'travelMode']);
  });

  it('adds stops and saves them in MongoDB', async () => {
    const id = await trailWithStops();
    const saved = await Trail.findById(id);
    assert.equal(saved.stops.length, 4);
    assert.equal(saved.stops[0].name, 'West 1');
    assert.equal(saved.stops[0].category, 'Cafe'); // default value
  });

  it('rejects wrong stop data', async () => {
    const { body } = await createTrail();

    const bad = await addStop(body._id, { name: '', lat: 200, lng: 73.8, opensAt: '25:00' });
    assert.equal(bad.status, 400);
    assert.deepEqual(bad.body.error.details.map((d) => d.field).sort(), ['lat', 'name', 'opensAt']);

    const backwards = await addStop(body._id, {
      name: 'Cafe',
      lat: 18.5,
      lng: 73.8,
      opensAt: '14:00',
      closesAt: '10:00',
    });
    assert.equal(backwards.status, 400);
    assert.equal(backwards.body.error.details[0].message, 'Closing time must be after opening time');
  });

  it('allows at most 15 stops', async () => {
    const { body } = await createTrail();
    for (let i = 0; i < 15; i++) {
      await addStop(body._id, { name: `Stop ${i}`, lat: 18.5 + i * 0.001, lng: 73.8 });
    }
    const sixteenth = await addStop(body._id, { name: 'One too many', lat: 18.6, lng: 73.8 });
    assert.equal(sixteenth.status, 400);
    assert.match(sixteenth.body.error.message, /at most 15 stops/);
  });

  it('needs at least 2 stops to plan', async () => {
    const id = await trailWithStops(ZIGZAG.slice(0, 1));
    const res = await request(app).post(`/api/trails/${id}/plan`).set('Authorization', auth);
    assert.equal(res.status, 400);
  });

  it('plans a shorter route and saves the new order', async () => {
    const id = await trailWithStops();
    const res = await request(app).post(`/api/trails/${id}/plan`).set('Authorization', auth);

    assert.equal(res.status, 200);
    assert.ok(res.body.plan.kmAfter < res.body.plan.kmBefore);
    assert.equal(res.body.summary.totalKm, res.body.plan.kmAfter);

    // Both west places are now next to each other, and so are both east places
    const sides = res.body.stops.map((s) => s.name.split(' ')[0]);
    assert.ok(['West,West,East,East', 'East,East,West,West'].includes(sides.join(',')));

    const saved = await Trail.findById(id);
    assert.deepEqual(
      saved.stops.map((s) => s.name),
      res.body.stops.map((s) => s.name),
    );
  });

  it('chooses the route direction that avoids a closed place', async () => {
    // Same distance both ways, but "Early bird" closes at 10:30, so it must come first
    const id = await trailWithStops([
      { name: 'Late night', lat: 18.5, lng: 73.8, opensAt: '', closesAt: '' },
      { name: 'Middle', lat: 18.5, lng: 73.81 },
      { name: 'Early bird', lat: 18.5, lng: 73.82, closesAt: '10:30' },
    ]);
    const res = await request(app).post(`/api/trails/${id}/plan`).set('Authorization', auth);
    assert.equal(res.body.stops[0].name, 'Early bird');
    assert.ok(res.body.summary.schedule.every((entry) => entry.status !== 'closed'));
  });

  it('clears the old plan when a stop is added', async () => {
    const id = await trailWithStops();
    await request(app).post(`/api/trails/${id}/plan`).set('Authorization', auth);
    const res = await addStop(id, { name: 'New place', lat: 18.53, lng: 73.86 });
    assert.equal(res.body.plan, null);
  });

  it('keeps the plan when only a name changes, but clears it when a stop moves', async () => {
    const id = await trailWithStops();
    await request(app).post(`/api/trails/${id}/plan`).set('Authorization', auth);
    const stop = (await Trail.findById(id)).stops[0];
    const editStop = (body) =>
      request(app).patch(`/api/trails/${id}/stops/${stop._id}`).set('Authorization', auth).send(body);

    const renamed = await editStop({ name: 'Renamed', lat: stop.lat, lng: stop.lng });
    assert.notEqual(renamed.body.plan, null);

    const moved = await editStop({ lat: stop.lat + 0.01 });
    assert.equal(moved.body.plan, null);
  });

  it('marks a stop as visited and edits the trail', async () => {
    const id = await trailWithStops();
    const stopId = (await Trail.findById(id)).stops[0]._id;

    const visited = await request(app)
      .patch(`/api/trails/${id}/stops/${stopId}`)
      .set('Authorization', auth)
      .send({ visited: true });
    assert.equal(visited.body.stops[0].visited, true);

    const renamed = await request(app)
      .patch(`/api/trails/${id}`)
      .set('Authorization', auth)
      .send({ title: 'Sunday food walk', travelMode: 'walk' });
    assert.equal(renamed.body.title, 'Sunday food walk');
    assert.equal(renamed.body.travelMode, 'walk');
  });

  it('ignores fields that users are not allowed to change', async () => {
    const id = await trailWithStops();
    const before = await Trail.findById(id);
    await request(app)
      .patch(`/api/trails/${id}`)
      .set('Authorization', auth)
      .send({ user: '000000000000000000000000', title: 'Still mine' });
    const after = await Trail.findById(id);
    assert.equal(after.user.toString(), before.user.toString());
    assert.equal(after.title, 'Still mine');
  });

  it("keeps each user's trails private", async () => {
    const id = await trailWithStops();
    const otherUser = await signUp();

    const read = await request(app).get(`/api/trails/${id}`).set('Authorization', otherUser);
    const plan = await request(app).post(`/api/trails/${id}/plan`).set('Authorization', otherUser);
    const remove = await request(app).delete(`/api/trails/${id}`).set('Authorization', otherUser);
    assert.deepEqual([read.status, plan.status, remove.status], [404, 404, 404]);

    const list = await request(app).get('/api/trails').set('Authorization', otherUser);
    assert.deepEqual(list.body, []);
  });

  const duplicate = (trailId, authHeader = auth) =>
    request(app).post(`/api/trails/${trailId}/duplicate`).set('Authorization', authHeader);

  it('duplicates a trail with its settings and stops, unvisited and unplanned', async () => {
    const id = await trailWithStops();
    await request(app)
      .patch(`/api/trails/${id}`)
      .set('Authorization', auth)
      .send({ startTime: '08:30', travelMode: 'walk', budget: 500 });
    await request(app).post(`/api/trails/${id}/plan`).set('Authorization', auth);
    const original = await Trail.findById(id);
    await request(app)
      .patch(`/api/trails/${id}/stops/${original.stops[0]._id}`)
      .set('Authorization', auth)
      .send({ visited: true });

    const res = await duplicate(id);
    assert.equal(res.status, 201);
    assert.notEqual(res.body._id, id);
    assert.equal(res.body.title, 'Pune food day (copy)');
    assert.equal(res.body.city, 'Pune');
    assert.equal(res.body.startTime, '08:30');
    assert.equal(res.body.travelMode, 'walk');
    assert.equal(res.body.budget, 500);
    assert.equal(res.body.plan, null);
    assert.deepEqual(
      res.body.stops.map((s) => s.name),
      original.stops.map((s) => s.name),
    );
    assert.ok(res.body.stops.every((s) => s.visited === false));
    const originalStopIds = original.stops.map((s) => s._id.toString());
    assert.ok(res.body.stops.every((s) => !originalStopIds.includes(s._id)));

    // The original is unchanged
    const after = await Trail.findById(id);
    assert.equal(after.title, 'Pune food day');
    assert.notEqual(after.plan, null);
    assert.equal(after.stops[0].visited, true);

    const list = await request(app).get('/api/trails').set('Authorization', auth);
    assert.equal(list.body.length, 2);
  });

  it('keeps the copied title within 60 characters', async () => {
    const { body } = await createTrail({ title: 'A'.repeat(60) });
    const res = await duplicate(body._id);
    assert.equal(res.status, 201);
    assert.ok(res.body.title.length <= 60);
    assert.ok(res.body.title.endsWith(' (copy)'));
  });

  it("cannot duplicate another user's trail", async () => {
    const id = await trailWithStops();
    const otherUser = await signUp();

    const res = await duplicate(id, otherUser);
    assert.equal(res.status, 404);
    assert.equal(await Trail.countDocuments(), 1);
  });

  it('deletes a stop, then the trail', async () => {
    const id = await trailWithStops();
    const stopId = (await Trail.findById(id)).stops[0]._id;

    const afterStop = await request(app)
      .delete(`/api/trails/${id}/stops/${stopId}`)
      .set('Authorization', auth);
    assert.equal(afterStop.body.stops.length, 3);

    const missingStop = await request(app)
      .delete(`/api/trails/${id}/stops/${stopId}`)
      .set('Authorization', auth);
    assert.equal(missingStop.status, 404);

    const deleted = await request(app).delete(`/api/trails/${id}`).set('Authorization', auth);
    assert.equal(deleted.status, 204);
    assert.equal(await Trail.countDocuments(), 0);
  });

  it('answers 400 for an id that is not valid', async () => {
    const res = await request(app).get('/api/trails/not-an-id').set('Authorization', auth);
    assert.equal(res.status, 400);
    assert.equal(res.body.error.message, 'Invalid id');
  });
});
