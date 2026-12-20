import 'dotenv/config';

// All settings come from environment variables (see .env.example).
export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: Number(process.env.PORT) || 5050,
  mongoUri: process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/food-trail',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
  // Optional. Turns on "Continue with Google" (see the README for how to get one)
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
};

if (!env.jwtSecret) {
  console.error('JWT_SECRET is missing. Copy server/.env.example to server/.env first.');
  process.exit(1);
}
