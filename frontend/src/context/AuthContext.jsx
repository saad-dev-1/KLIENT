import { createContext, useState, useEffect, useCallback } from 'react';
import api from '../api/axios';

export const AuthContext = createContext(null);

function readSavedUser() {
  try {
    return localStorage.getItem('token') ? JSON.parse(localStorage.getItem('user') || 'null') : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  // Show the saved user straight away, then confirm the token with /me.
  const [user, setUser] = useState(readSavedUser);
  const [loading, setLoading] = useState(() => !!localStorage.getItem('token') && !readSavedUser());

  const saveSession = useCallback((nextUser, token) => {
    if (token) localStorage.setItem('token', token);
    localStorage.setItem('user', JSON.stringify(nextUser));
    setUser(nextUser);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('token')) return;
    api
      .get('/me')
      .then((res) => saveSession(res.data))
      .catch((err) => {
        // A 401 is handled by the axios interceptor; keep the session on network errors.
        if (err.response?.status === 401) clearSession();
      })
      .finally(() => setLoading(false));
  }, [saveSession, clearSession]);

  const authenticate = useCallback(
    async (path, data) => {
      const { data: body } = await api.post(path, data);
      // Password was right, but a code is still needed: no session yet.
      if (body.two_factor_required) return body;
      saveSession(body.user, body.token);
      return body;
    },
    [saveSession]
  );

  const register = (data) => authenticate('/register', data);
  const login = (data) => authenticate('/login', data);
  const loginDemo = () => authenticate('/demo');

  const logout = async () => {
    try {
      await api.post('/logout');
    } catch {
      // The token may already be invalid; sign out locally either way.
    }
    clearSession();
  };

  /** Merge changes (name, email, currency) into the signed-in user. */
  const updateUser = useCallback((changes) => {
    setUser((prev) => {
      const next = { ...prev, ...changes };
      localStorage.setItem('user', JSON.stringify(next));
      return next;
    });
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, register, login, loginDemo, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
}
