// Creates a demo account with one sample trail, so the app can be tried right away.
// Run with: npm run seed
import mongoose from 'mongoose';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { User } from './models/User.js';
import { Trail } from './models/Trail.js';

const DEMO_USER = { name: 'Demo Foodie', email: 'demo@foodtrail.app', password: 'demo1234' };

// Real places in Pune (locations from OpenStreetMap). Opening times are sample values.
// They are added in a deliberately messy order, so "Plan best route" has something to fix.
const PUNE_STOPS = [
  {
    name: 'Vaishali',
    category: 'Restaurant',
    lat: 18.520848,
    lng: 73.8412179,
    mustTry: 'SPDP and filter coffee',
    cost: 250,
    minutesToSpend: 45,
    opensAt: '07:30',
    closesAt: '22:30',
  },
  {
    name: 'Kayani Bakery',
    category: 'Bakery',
    lat: 18.514857,
    lng: 73.8800072,
    mustTry: 'Shrewsbury biscuits',
    cost: 300,
    minutesToSpend: 20,
    opensAt: '07:30',
    closesAt: '13:00',
  },
  {
    name: 'Cafe Good Luck',
    category: 'Cafe',
    lat: 18.5172995,
    lng: 73.8414591,
    mustTry: 'Bun maska with Irani chai',
    cost: 150,
    minutesToSpend: 30,
    opensAt: '07:00',
    closesAt: '23:30',
  },
  {
    name: 'German Bakery',
    category: 'Cafe',
    lat: 18.5396234,
    lng: 73.8873711,
    mustTry: 'Cheesecake',
    cost: 400,
    minutesToSpend: 40,
    opensAt: '08:00',
    closesAt: '23:00',
  },
  {
    name: 'Chitale Bandhu Mithaiwale',
    category: 'Dessert',
    lat: 18.5135592,
    lng: 73.8536522,
    mustTry: 'Bakarwadi',
    cost: 250,
    minutesToSpend: 15,
    opensAt: '08:00',
    closesAt: '13:00',
  },
  {
    name: 'Vohuman Cafe',
    category: 'Cafe',
    lat: 18.5324382,
    lng: 73.8768496,
    mustTry: 'Cheese omelette',
    cost: 200,
    minutesToSpend: 30,
    opensAt: '07:00',
    closesAt: '12:30',
  },
  {
    name: 'Shreyas',
    category: 'Restaurant',
    lat: 18.5194183,
    lng: 73.8440083,
    mustTry: 'Maharashtrian thali',
    cost: 450,
    minutesToSpend: 60,
    opensAt: '11:30',
    closesAt: '15:30',
  },
  {
    name: 'Marz-O-Rin',
    category: 'Cafe',
    lat: 18.5165106,
    lng: 73.8790851,
    mustTry: 'Cold coffee',
    cost: 200,
    minutesToSpend: 20,
    opensAt: '09:00',
    closesAt: '22:30',
  },
];

try {
  await connectDB(env.mongoUri);

  // Start fresh: remove the old demo account and its trails
  const oldUser = await User.findOne({ email: DEMO_USER.email });
  if (oldUser) {
    await Trail.deleteMany({ user: oldUser._id });
    await oldUser.deleteOne();
  }

  const user = await User.create(DEMO_USER);
  await Trail.create({
    user: user._id,
    title: 'Pune food day',
    city: 'Pune',
    startTime: '09:30',
    travelMode: 'scooter',
    budget: 2500,
    stops: PUNE_STOPS,
  });

  console.log(`Demo data ready. Log in with ${DEMO_USER.email} / ${DEMO_USER.password}`);
} catch (err) {
  console.error('Seeding failed:', err.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
