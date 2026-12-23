/**
 * Keeps the logged-in user and the JWT, and exposes login / register / logout.
 */
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi } from '../api/services';
import { TOKEN_KEY, setUnauthorizedHandler } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [sessionExpired, setSessionExpired] = useState(false);

  const clearSession = useCallback(() => {
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
  }, []);

  // On first load, restore the session if a token is stored
  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession();
      setSessionExpired(true);
    });
    if (!localStorage.getItem(TOKEN_KEY)) {
      setIsCheckingSession(false);
      return;
    }
    authApi
      .me()
      .then((result) => setUser(result.user))
      .catch(clearSession)
      .finally(() => setIsCheckingSession(false));
  }, [clearSession]);

  const startSession = useCallback((result) => {
    localStorage.setItem(TOKEN_KEY, result.token);
    setSessionExpired(false);
    setUser(result.user);
    return result.user;
  }, []);

  const login = useCallback((email, password) => authApi.login({ email, password }).then(startSession), [startSession]);
  const register = useCallback((payload) => authApi.register(payload).then(startSession), [startSession]);

  const logout = useCallback(async () => {
    try {
      await authApi.logout(); // revokes the token on the server
    } finally {
      clearSession();
    }
  }, [clearSession]);

  const refreshUser = useCallback(() => authApi.me().then((result) => setUser(result.user)), []);

  const value = useMemo(
    () => ({ user, isCheckingSession, sessionExpired, login, register, logout, clearSession, refreshUser, setUser }),
    [user, isCheckingSession, sessionExpired, login, register, logout, clearSession, refreshUser]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
