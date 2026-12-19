import { describe, it, before, after, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app, startDb, stopDb, signUp } from './helpers.js';

// We replace the real internet call (fetch) with a fake one,
// so these tests are fast and do not depend on OpenStreetMap being online.
const fakeResponse = (ok, data) => ({ ok, json: async () => data });

describe('Place search API', () => {
  let auth;

  before(async () => {
    await startDb();
    auth = await signUp();
  });
  after(stopDb);
  afterEach(() => mock.restoreAll());

  const search = (q) =>
    request(app).get('/api/places/search').query({ q }).set('Authorization', auth);

  it('needs at least 3 characters', async () => {
    const res = await search('ab');
    assert.equal(res.status, 400);
  });

  it('returns simple results and caches repeated searches', async () => {
    const fetchMock = mock.method(globalThis, 'fetch', async () =>
      fakeResponse(true, [
        { name: 'Vaishali', display_name: 'Vaishali, FC Road, Pune', lat: '18.5208', lon: '73.8412' },
      ]),
    );

    const first = await search('vaishali pune');
    const second = await search('Vaishali Pune');

    assert.equal(first.status, 200);
    assert.deepEqual(first.body, [
      { name: 'Vaishali', address: 'Vaishali, FC Road, Pune', lat: 18.5208, lng: 73.8412 },
    ]);
    assert.deepEqual(second.body, first.body);
    assert.equal(fetchMock.mock.callCount(), 1); // second answer came from the cache
  });

  it('answers 502 when the map service is down', async () => {
    mock.method(globalThis, 'fetch', async () => {
      throw new Error('network down');
    });
    const res = await search('kayani bakery');
    assert.equal(res.status, 502);
    assert.match(res.body.error.message, /tap the map instead/);
  });
});
