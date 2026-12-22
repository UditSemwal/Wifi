import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';
import { api, apiEvents, tokenStore } from '../api/client.js';

const AuthContext = createContext(null);
export const useAuth = () => use(AuthContext);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => tokenStore.get());

  const logout = useCallback(() => {
    tokenStore.clear();
    setToken(null);
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await api.post('/auth/login', { email, password });
    tokenStore.set(result.token);
    setToken(result.token);
  }, []);

  // The server rejected the saved login, so go back to the login page.
  useEffect(() => {
    apiEvents.addEventListener('logout', logout);
    return () => apiEvents.removeEventListener('logout', logout);
  }, [logout]);

  const value = useMemo(
    () => ({ loggedIn: Boolean(token), login, logout }),
    [token, login, logout],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}
