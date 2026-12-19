import { createContext, useContext, useEffect, useState } from 'react';
import { api, clearToken, getToken, setToken } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  // If a token is saved, we are "loading" until /auth/me confirms who it belongs to.
  const [loading, setLoading] = useState(Boolean(getToken()));

  useEffect(() => {
    if (!getToken()) return;
    api
      .get('/auth/me')
      .then((res) => setUser(res.data))
      // A 401 is handled (token cleared) by the API client. Any other failure, such as the
      // server being down, must keep the token so the session comes back when it returns.
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  async function authenticate(path, body) {
    const res = await api.post(path, body);
    setToken(res.data.token);
    setUser(res.data.user);
  }

  const login = (email, password) => authenticate('/auth/login', { email, password });
  const register = (name, email, password) =>
    authenticate('/auth/register', { name, email, password });

  function logout() {
    clearToken();
    setUser(null);
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
