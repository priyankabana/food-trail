import { describe, it, before, after, beforeEach, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { OAuth2Client } from 'google-auth-library';
import { app, startDb, stopDb, clearDb } from './helpers.js';
import { env } from '../src/config/env.js';

const ASHA = { sub: 'google-123', email: 'asha@gmail.com', email_verified: true, name: 'Asha Patil' };

// Pretend to be Google: the token "checks out" and belongs to this person.
// It also makes sure the server asks Google about tokens made for OUR app.
function fakeGoogle(profile) {
  mock.method(OAuth2Client.prototype, 'verifyIdToken', async ({ audience }) => {
    assert.equal(audience, env.googleClientId);
    return { getPayload: () => profile };
  });
}

const googleLogin = () => request(app).post('/api/auth/google').send({ credential: 'token-from-google' });

describe('Continue with Google', () => {
  before(startDb);
  after(stopDb);
  beforeEach(clearDb);
  afterEach(() => mock.restoreAll());

  it('creates an account the first time and finds the same one after that', async () => {
    fakeGoogle(ASHA);
    const first = await googleLogin();
    assert.equal(first.status, 200);
    assert.equal(first.body.user.name, 'Asha Patil');
    assert.equal(first.body.user.email, 'asha@gmail.com');

    const second = await googleLogin();
    assert.equal(second.body.user._id, first.body.user._id); // no duplicate account

    // The token we give back works like a normal login token
    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${first.body.token}`);
    assert.equal(me.status, 200);
  });

  it('joins an existing account with the same email, and the password still works', async () => {
    const signUp = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'asha@gmail.com', password: 'password123' });

    fakeGoogle(ASHA);
    const res = await googleLogin();
    assert.equal(res.body.user._id, signUp.body.user._id);

    const login = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@gmail.com', password: 'password123' });
    assert.equal(login.status, 200);
  });

  it('tells Google users to use the Google button instead of a password', async () => {
    fakeGoogle(ASHA);
    await googleLogin();

    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'asha@gmail.com', password: 'guess1234' });
    assert.equal(res.status, 401);
    assert.match(res.body.error.message, /Continue with Google/);
  });

  it('rejects a fake or expired Google token', async () => {
    mock.method(OAuth2Client.prototype, 'verifyIdToken', async () => {
      throw new Error('Invalid token signature');
    });
    const res = await googleLogin();
    assert.equal(res.status, 401);
    assert.equal(res.body.error.message, 'Google sign-in failed. Please try again');
  });

  it('rejects a Google account whose email is not verified', async () => {
    fakeGoogle({ ...ASHA, email_verified: false });
    const res = await googleLogin();
    assert.equal(res.status, 401);
  });

  it('needs the token from Google', async () => {
    const res = await request(app).post('/api/auth/google').send({});
    assert.equal(res.status, 400);
    assert.equal(res.body.error.details[0].field, 'credential');
  });

  it('is turned off when the server has no Google Client ID', async () => {
    const saved = env.googleClientId;
    env.googleClientId = '';
    try {
      const res = await googleLogin();
      assert.equal(res.status, 503);
    } finally {
      env.googleClientId = saved;
    }
  });
});
