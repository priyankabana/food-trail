// Public page. Google asks for a privacy policy before "Continue with Google" can be used by everyone.
const ISSUES_URL = 'https://github.com/priyankabana/food-trail/issues';

export default function PrivacyPage() {
  return (
    <article className="card legal">
      <h1>Privacy policy</h1>
      <p className="muted small">Last updated: 20 December 2026</p>
      <p>
        Food Trail is a student project that helps you plan the shortest route through the food spots you want
        to try.
      </p>

      <h2>What we store</h2>
      <ul>
        <li>Your name and email address.</li>
        <li>Your password, but only as a secure hash. The real password is never stored.</li>
        <li>
          If you use “Continue with Google”: your Google account id, name and email address, which Google
          shares with us when you sign in. We never get your Google password.
        </li>
        <li>The trails and food spots you add.</li>
      </ul>

      <h2>Why we store it</h2>
      <p>Only to log you in and show you your own trails. Nobody else can see your trails.</p>

      <h2>What we do not do</h2>
      <p>No ads and no tracking. We never sell or share your data.</p>

      <h2>Other services the app uses</h2>
      <ul>
        <li>MongoDB Atlas stores the data, and Render runs the app.</li>
        <li>
          Map images come from OpenStreetMap. Place search sends only the words you type to OpenStreetMap,
          through our server.
        </li>
        <li>Google, only if you choose “Continue with Google”.</li>
      </ul>

      <h2>Your login</h2>
      <p>Your login token is saved in your browser until you log out.</p>

      <h2>Deleting your data</h2>
      <p>
        You can delete your trails at any time. To delete your account, open an issue on the{' '}
        <a href={ISSUES_URL}>project’s GitHub page</a> and it will be removed.
      </p>

      <h2>The demo account</h2>
      <p>
        The demo account is shared by everyone and is reset often. Please do not save anything personal in it.
      </p>
    </article>
  );
}
