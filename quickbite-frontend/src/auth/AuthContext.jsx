import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { login as loginRequest, checkSession } from '../api/userService';
import { isTokenExpired, tokenExpiresAt } from '../utils/token';

const AuthContext = createContext(null);
const MAX_TIMER_MS = 2 ** 31 - 1;
const VERIFY_MS = 60 * 1000;

function clearSession() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
}

// A stored user only counts as signed in while its token has not expired.
function readSession() {
  const token = localStorage.getItem('token');
  const stored = localStorage.getItem('user');
  if (!token || !stored || isTokenExpired(token)) {
    clearSession();
    return null;
  }
  try {
    return JSON.parse(stored);
  } catch {
    clearSession();
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(readSession);

  const logout = useCallback(() => {
    clearSession();
    setUser(null);
  }, []);

  async function login(credentials) {
    const response = await loginRequest(credentials);
    const { token, email, role } = response.data;

    localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify({ email, role }));
    setUser({ email, role });
    return { email, role };
  }

  // sign out by itself when the token runs out, and re-check when the tab wakes up
  useEffect(() => {
    if (!user) return undefined;

    const expiresAt = tokenExpiresAt(localStorage.getItem('token'));
    if (!expiresAt) {
      logout();
      return undefined;
    }

    const timer = setTimeout(logout, Math.min(Math.max(expiresAt - Date.now(), 0), MAX_TIMER_MS));
    function recheck() {
      if (document.visibilityState === 'visible' && isTokenExpired(localStorage.getItem('token'))) logout();
    }
    document.addEventListener('visibilitychange', recheck);

    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', recheck);
    };
  }, [user, logout]);

  // ask the server whether the account is still active: on open, every minute, and when the tab comes back
  useEffect(() => {
    if (!user) return undefined;
    let stopped = false;

    async function verify() {
      if (document.visibilityState === 'hidden') return;
      try {
        await checkSession();
      } catch (err) {
        // only an answer from the server counts, a dropped connection does not sign anyone out
        if (!stopped && (err.status === 401 || err.status === 403)) {
          sessionStorage.setItem('authNotice', 'You were signed out. Your session ended or your account is no longer active.');
          logout();
        }
      }
    }

    verify();
    const timer = setInterval(verify, VERIFY_MS);
    document.addEventListener('visibilitychange', verify);

    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', verify);
    };
  }, [user, logout]);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}