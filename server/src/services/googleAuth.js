// "Continue with Google": the browser gets a signed ID token from Google and sends it to us.
// Google's official library checks that the token is real, not expired, and made for our app.
import { OAuth2Client } from 'google-auth-library';

const googleClient = new OAuth2Client();

// Returns the person's Google profile: { sub (Google's id), email, email_verified, name }
export async function verifyGoogleToken(idToken, clientId) {
  const ticket = await googleClient.verifyIdToken({ idToken, audience: clientId });
  return ticket.getPayload();
}
