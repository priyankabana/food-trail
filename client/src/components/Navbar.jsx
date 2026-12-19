import { Link } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();

  return (
    <header className="navbar">
      <Link to="/" className="brand">
        🍜 Food <span>Trail</span>
      </Link>
      {user && (
        <div className="navbar-user">
          <span className="muted">Hi, {user.name.split(' ')[0]}</span>
          <button className="btn btn-ghost btn-small" onClick={logout}>
            Log out
          </button>
        </div>
      )}
    </header>
  );
}
