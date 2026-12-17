import React, { createContext, useState, useContext } from "react";
import { authenticateUser } from "../services/api";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // null = Chưa đăng nhập

  const login = (username, password) => {
    const result = authenticateUser(username, password);
    if (result.success) {
      setUser(result.user);
      return { success: true };
    }
    return { success: false, message: result.message };
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
