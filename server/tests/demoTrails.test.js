import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import mongoose from 'mongoose';
import { Trail } from '../src/models/Trail.js';
import { trailSchema, stopSchema } from '../src/validators/trailSchemas.js';
import { routeLengthKm, planBestRoute } from '../src/services/routePlanner.js';

const trails = JSON.parse(fs.readFileSync(new URL('../src/demoTrails.json', import.meta.url), 'utf8'));

describe('Demo trails', () => {
  it('pass the same checks as anything a user sends (API and database rules)', () => {
    for (const trail of trails) {
      const { stops, ...settings } = trail;
      assert.ok(trailSchema.safeParse(settings).success, trail.title);
      for (const stop of stops) assert.ok(stopSchema.safeParse(stop).success, `${trail.title}: ${stop.name}`);

      const error = new Trail({ ...trail, user: new mongoose.Types.ObjectId() }).validateSync();
      assert.equal(error, undefined, `${trail.title}: ${error?.message}`);
    }
  });

  it('all get shorter when the route is planned', () => {
    for (const { title, stops } of trails) {
      assert.ok(routeLengthKm(planBestRoute(stops)) < routeLengthKm(stops), title);
    }
  });
});
