import { GoogleOAuthProvider, GoogleLogin } from '@react-oauth/google';

// Set in client/.env (see client/.env.example). Without it, the Google button is simply not shown.
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;

// "Continue with Google": Google signs the person in and gives us an ID token (the "credential"),
// which our server checks before it logs them in.
export default function GoogleButton({ onCredential, onError }) {
  if (!GOOGLE_CLIENT_ID) return null;

  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <p className="divider">or</p>
      <div className="google-button">
        <GoogleLogin
          onSuccess={(response) => onCredential(response.credential)}
          onError={() => onError('Google sign-in did not work. Please try again.')}
          text="continue_with"
          shape="pill"
          width="300"
        />
      </div>
    </GoogleOAuthProvider>
  );
}
