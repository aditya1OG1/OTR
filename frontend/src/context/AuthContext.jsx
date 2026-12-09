import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { setUnauthorizedHandler } from "../api/client";
import { api } from "../api/endpoints";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: "loading", user: null, notice: "" });

  useEffect(() => {
    setUnauthorizedHandler(() =>
      setState((current) =>
        current.status === "authenticated"
          ? { status: "anonymous", user: null, notice: "Your session has expired. Please sign in again." }
          : current
      )
    );
    api
      .me()
      .then((me) => setState({ status: "authenticated", user: me.username, notice: "" }))
      .catch(() => setState({ status: "anonymous", user: null, notice: "" }));
    return () => setUnauthorizedHandler(null);
  }, []);

  const login = useCallback(async (username, password) => {
    const result = await api.login(username, password);
    setState({ status: "authenticated", user: result.username, notice: "" });
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setState({ status: "anonymous", user: null, notice: "You have been signed out." });
    }
  }, []);

  const value = useMemo(() => ({ ...state, login, logout }), [state, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  return useContext(AuthContext);
}
