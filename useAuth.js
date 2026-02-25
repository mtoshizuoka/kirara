// src/hooks/useAuth.js
import { useState, useEffect, useContext, createContext } from "react";
import { subscribeAuth, login, logout, resetPassword } from "../lib/pb";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user,    setUser]    = useState(undefined); // undefined = 初期化中
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsub = subscribeAuth(u => {
      setUser(u);
      setLoading(false);
    });
    return unsub;
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, resetPassword }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
