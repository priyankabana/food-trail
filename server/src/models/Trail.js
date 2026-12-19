import mongoose from 'mongoose';

export const CATEGORIES = ['Cafe', 'Street food', 'Restaurant', 'Bakery', 'Dessert', 'Other'];
export const TRAVEL_MODES = ['walk', 'scooter', 'car'];
export const MAX_STOPS = 15;

// A stop is one food place on the trail. Stops are stored inside their trail,
// because they are always loaded and saved together with it.
const stopSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 80 },
  category: { type: String, enum: CATEGORIES, default: 'Cafe' },
  lat: { type: Number, required: true, min: -90, max: 90 },
  lng: { type: Number, required: true, min: -180, max: 180 },
  mustTry: { type: String, trim: true, maxlength: 100, default: '' },
  cost: { type: Number, min: 0, default: 0 },
  minutesToSpend: { type: Number, min: 5, max: 240, default: 30 },
  // Times are "HH:MM" text, e.g. "09:30". Empty text means "not given".
  opensAt: { type: String, default: '' },
  closesAt: {
    type: String,
    default: '',
    validate: {
      // "HH:MM" text can be compared directly: "09:30" < "13:00"
      validator(closesAt) {
        return !closesAt || !this.opensAt || closesAt > this.opensAt;
      },
      message: 'Closing time must be after opening time',
    },
  },
  visited: { type: Boolean, default: false },
});

// Saved after "Plan best route", so the app can show how much distance was saved.
const planSchema = new mongoose.Schema(
  {
    kmBefore: Number,
    kmAfter: Number,
    plannedAt: Date,
  },
  { _id: false },
);

const trailSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 60 },
    city: { type: String, trim: true, maxlength: 60, default: '' },
    startTime: { type: String, default: '10:00' },
    travelMode: { type: String, enum: TRAVEL_MODES, default: 'scooter' },
    budget: { type: Number, min: 0, default: 0 },
    stops: [stopSchema],
    plan: { type: planSchema, default: null },
  },
  { timestamps: true },
);

trailSchema.set('toJSON', {
  transform: (_doc, trail) => {
    delete trail.__v;
    return trail;
  },
});

export const Trail = mongoose.model('Trail', trailSchema);
