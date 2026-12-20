// Public page. Google asks for terms of service before "Continue with Google" can be used by everyone.
const ISSUES_URL = 'https://github.com/priyankabana/food-trail/issues';

export default function TermsPage() {
  return (
    <article className="card legal">
      <h1>Terms of service</h1>
      <p className="muted small">Last updated: 20 December 2026</p>
      <ul>
        <li>Food Trail is a free student project. It is provided “as is”, without any guarantee.</li>
        <li>
          Distances are straight-line estimates and travel times are averages. Opening times and prices in the
          demo trails are sample values. Always check before you go.
        </li>
        <li>
          Please use the app fairly: do not try to break it, overload it, or get into other people’s accounts.
        </li>
        <li>What you add is yours, and you are responsible for it.</li>
        <li>The service may change or stop at any time. The demo account is reset often.</li>
        <li>Map data © OpenStreetMap contributors.</li>
        <li>
          Questions? Open an issue on the <a href={ISSUES_URL}>project’s GitHub page</a>.
        </li>
      </ul>
    </article>
  );
}
