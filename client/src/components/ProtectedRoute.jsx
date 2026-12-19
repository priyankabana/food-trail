import { Navigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';

// Shows the page only to logged-in users. Everyone else goes to the login page.
export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth();

  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace />;
  return children;
}
