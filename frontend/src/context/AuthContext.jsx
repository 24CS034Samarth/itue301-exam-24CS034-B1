import { createContext, useContext, useState } from 'react';

const AUTH_STORAGE_KEY = 'medislot_auth';

const EMPTY_AUTH = {
  user: null,
  token: null,
  role: null,
};

function loadStoredAuth() {
  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) return EMPTY_AUTH;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.token) {
      return EMPTY_AUTH;
    }
    return {
      user: parsed.user ?? null,
      token: parsed.token,
      role: parsed.role ?? parsed.user?.role ?? null,
    };
  } catch {
    return EMPTY_AUTH;
  }
}

export const AuthContext = createContext({
  user: null,
  token: null,
  role: null,
  login: () => {},
  logout: () => {},
});

/**
 * Provides global authentication state ({ user, token, role }) persisted in localStorage.
 */
export function AuthProvider({ children }) {
  const [auth, setAuth] = useState(() => loadStoredAuth());

  const login = (credentials) => {
    const nextAuth = {
      user: credentials?.user ?? null,
      token: credentials?.token ?? null,
      role: credentials?.role ?? credentials?.user?.role ?? null,
    };

    setAuth(nextAuth);

    try {
      if (nextAuth.token) {
        localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(nextAuth));
      } else {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      }
    } catch {
      // Ignore storage quota or private-mode errors
    }
  };

  const logout = () => {
    setAuth(EMPTY_AUTH);
    try {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage access errors
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user: auth.user,
        token: auth.token,
        role: auth.role,
        login,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
