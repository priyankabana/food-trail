// Runs before the app is imported, so the app starts in test mode.
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret';
