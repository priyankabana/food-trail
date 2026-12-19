import './setup-env.js';
import mongoose from 'mongoose';
import request from 'supertest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';

// Tests use a throwaway in-memory MongoDB, so they never touch real data.
let mongo;
export const app = createApp();

export async function startDb() {
  mongo = await MongoMemoryServer.create();
  await mongoose.connect(mongo.getUri());
}

export async function stopDb() {
  await mongoose.disconnect();
  await mongo.stop();
}

export async function clearDb() {
  const collections = Object.values(mongoose.connection.collections);
  await Promise.all(collections.map((collection) => collection.deleteMany({})));
}

// Signs up a new user and returns the "Authorization" header value for them.
let userCount = 0;
export async function signUp() {
  userCount += 1;
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Test User', email: `user${userCount}@example.com`, password: 'password123' });
  return `Bearer ${res.body.token}`;
}
