import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { homePathForRole } from '../utils/roleHome';

// login and register pages: someone already signed in goes straight to their home
export function GuestOnly() {
  const { user } = useAuth();
  return user ? <Navigate to={homePathForRole(user.role)} replace /> : <Outlet />;
}

// "/" goes to the home page when signed in, otherwise to login
export function HomeRedirect() {
  const { user } = useAuth();
  return <Navigate to={user ? homePathForRole(user.role) : '/login'} replace />;
}