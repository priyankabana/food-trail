// Creates a demo account with sample food trails in 7 cities, so the app can be tried right away.
// Run with: npm run seed
import fs from 'node:fs';
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Trail } from './models/Trail.js';

const DEMO_USER = { name: 'Demo Foodie', email: 'demo@foodtrail.app', password: 'demo1234' };

// Real food places (locations from OpenStreetMap). Opening times and prices are sample values.
// Each trail lists its spots in a deliberately messy order, so "Plan best route" has something to fix.
const DEMO_TRAILS = JSON.parse(fs.readFileSync(new URL('./demoTrails.json', import.meta.url), 'utf8'));

try {
  await connectDB(env.mongoUri);

  // Start fresh: remove the old demo account and its trails
  const oldUser = await User.findOne({ email: DEMO_USER.email });
  if (oldUser) {
    await Trail.deleteMany({ user: oldUser._id });
    await oldUser.deleteOne();
  }

  const user = await User.create(DEMO_USER);
  // "My trails" shows the newest first, so the first trail in the file (Pune) is created last
  for (const trail of [...DEMO_TRAILS].reverse()) {
    await Trail.create({ ...trail, user: user._id });
  }

  console.log(
    `Demo data ready (${DEMO_TRAILS.length} trails). Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`,
  );
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
