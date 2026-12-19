import { z } from 'zod';
import { CATEGORIES, TRAVEL_MODES } from '../models/Trail.js';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/; // 24-hour "HH:MM"
const time = z.string().regex(TIME, 'Use 24-hour time like 09:30');
const optionalTime = z.union([z.literal(''), time]).optional(); // empty text = not given

export const trailSchema = z.object({
  title: z.string().trim().min(1, 'Give your trail a name').max(60, 'Keep it under 60 characters'),
  city: z.string().trim().max(60, 'Keep it under 60 characters').optional(),
  startTime: time.optional(),
  travelMode: z.enum(TRAVEL_MODES).optional(),
  budget: z.number().min(0, 'Budget cannot be negative').max(1_000_000).optional(),
});

export const stopSchema = z.object({
  name: z.string().trim().min(1, 'Give the place a name').max(80, 'Keep it under 80 characters'),
  category: z.enum(CATEGORIES).optional(),
  lat: z
    .number()
    .min(-90, 'Latitude must be between -90 and 90')
    .max(90, 'Latitude must be between -90 and 90'),
  lng: z
    .number()
    .min(-180, 'Longitude must be between -180 and 180')
    .max(180, 'Longitude must be between -180 and 180'),
  mustTry: z.string().trim().max(100, 'Keep it under 100 characters').optional(),
  cost: z.number().min(0, 'Cost cannot be negative').max(100_000).optional(),
  minutesToSpend: z.number().int().min(5, 'At least 5 minutes').max(240, 'At most 240 minutes').optional(),
  opensAt: optionalTime,
  closesAt: optionalTime,
  visited: z.boolean().optional(),
});

// For edits every field is optional: send only what changed.
export const trailUpdateSchema = trailSchema.partial();
export const stopUpdateSchema = stopSchema.partial();
