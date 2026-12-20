import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { verifyGoogleToken } from '../services/googleAuth.js';
import { ApiError } from '../utils/ApiError.js';

function createToken(user) {
  return jwt.sign({ userId: user.id }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

// POST /api/auth/register
export async function register(req, res) {
  const { name, email, password } = req.body;

  if (await User.exists({ email })) {
    throw new ApiError(409, 'This email is already registered. Try logging in');
  }

  const user = await User.create({ name, email, password });
  res.status(201).json({ token: createToken(user), user });
}

// POST /api/auth/login
export async function login(req, res) {
  const { email, password } = req.body;
  const user = await User.findOne({ email }).select('+password');

  // Accounts made with "Continue with Google" have no password, so tell the person what to do.
  // (This shows that the email is registered, but the sign-up form shows that anyway.)
  if (user && !user.password) {
    throw new ApiError(401, 'This account uses Google sign-in. Please use "Continue with Google"');
  }

  // One message for both "no such email" and "wrong password", so the form does not say which one was wrong
  if (!user || !(await user.checkPassword(password))) {
    throw new ApiError(401, 'Wrong email or password');
  }

  res.json({ token: createToken(user), user });
}

// POST /api/auth/google
// The browser sends the ID token it got from Google's button.
export async function googleLogin(req, res) {
  if (!env.googleClientId) {
    throw new ApiError(503, 'Google sign-in is not set up on this server');
  }

  let profile;
  try {
    profile = await verifyGoogleToken(req.body.credential, env.googleClientId);
  } catch {
    throw new ApiError(401, 'Google sign-in failed. Please try again');
  }
  if (!profile.email_verified) {
    throw new ApiError(401, 'Please verify your Google email address first');
  }

  // Find the person by their Google account, or by email if they signed up with a password before.
  // Google has checked that they own this email, so it is safe to join the two.
  const email = profile.email.toLowerCase();
  let user = (await User.findOne({ googleId: profile.sub })) || (await User.findOne({ email }));

  if (!user) {
    const name = (profile.name || email.split('@')[0]).slice(0, 50);
    user = await User.create({ name, email, googleId: profile.sub });
  } else if (!user.googleId) {
    user.googleId = profile.sub;
    await user.save();
  }

  res.json({ token: createToken(user), user });
}

// GET /api/auth/me
export function getMe(req, res) {
  res.json({ user: req.user });
}
