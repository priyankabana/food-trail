export const CATEGORIES = ['Cafe', 'Street food', 'Restaurant', 'Bakery', 'Dessert', 'Other'];

export const CATEGORY_EMOJI = {
  Cafe: '☕',
  'Street food': '🌯',
  Restaurant: '🍽️',
  Bakery: '🥐',
  Dessert: '🍨',
  Other: '📍',
};

export const TRAVEL_MODES = { walk: 'Walking', scooter: 'Scooter', car: 'Car' };

export function formatMoney(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
}

// Finds the server's error message for one form field, e.g. fieldError(error, 'email')
export function fieldError(error, field) {
  return error?.details?.find((detail) => detail.field === field)?.message;
}
