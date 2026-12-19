import { describe, it, before, after, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { app, startDb, stopDb, clearDb } from './helpers.js';
import { User } from '../src/models/User.js';

const newUser = { name: 'Asha', email: 'Asha@Example.com', password: 'password123' };

describe('Auth API', () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);

  it('registers a user and stores only a hashed password', async () => {
    const res = await request(app).post('/api/auth/register').send(newUser);

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.email, 'asha@example.com'); // saved in lowercase
    assert.equal(res.body.user.password, undefined); // never sent back

    const saved = await User.findOne({ email: 'asha@example.com' }).select('+password');
    assert.notEqual(saved.password, 'password123');
  });

  it('rejects bad input with a message for each field', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'A', email: 'not-an-email', password: 'short' });

    assert.equal(res.status, 400);
    const fields = res.body.error.details.map((d) => d.field).sort();
    assert.deepEqual(fields, ['email', 'name', 'password']);
  });

  it('does not allow the same email twice', async () => {
    await request(app).post('/api/auth/register').send(newUser);
    const res = await request(app).post('/api/auth/register').send(newUser);
    assert.equal(res.status, 409);
  });

  it('logs in with the right password only', async () => {
    await request(app).post('/api/auth/register').send(newUser);

    const ok = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'password123' });
    assert.equal(ok.status, 200);
    assert.ok(ok.body.token);

    const wrong = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@example.com', password: 'wrong-password' });
    assert.equal(wrong.status, 401);
    assert.equal(wrong.body.error.message, 'Wrong email or password');
  });

  it('protects /me: no token or a fake token gets 401', async () => {
    const { body } = await request(app).post('/api/auth/register').send(newUser);

    assert.equal((await request(app).get('/api/auth/me')).status, 401);
    const fake = await request(app).get('/api/auth/me').set('Authorization', 'Bearer fake.token.here');
    assert.equal(fake.status, 401);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${body.token}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.user.name, 'Asha');
  });

  it('answers broken JSON and unknown routes with clear errors', async () => {
    const broken = await request(app)
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{"email": ');
    assert.equal(broken.status, 400);
    assert.equal(broken.body.error.message, 'Request body is not valid JSON');

    const missing = await request(app).get('/api/does-not-exist');
    assert.equal(missing.status, 404);
  });
});
