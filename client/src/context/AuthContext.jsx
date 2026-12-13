import { useEffect, useState } from "react";
import api from "../api/axios";
import { AuthContext } from "./auth-context";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      return JSON.parse(
        sessionStorage.getItem("migrationops_user")
      );
    } catch {
      return null;
    }
  });

  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const verifySession = async () => {
      const token = sessionStorage.getItem("migrationops_token");

      if (!token) {
        setUser(null);
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("/auth/me");
        const currentUser = response.data.data.user;

        setUser(currentUser);
        sessionStorage.setItem(
          "migrationops_user",
          JSON.stringify(currentUser)
        );
      } catch {
        sessionStorage.removeItem("migrationops_token");
        sessionStorage.removeItem("migrationops_user");
        setUser(null);
      } finally {
        setLoading(false);
      }
    };

    verifySession();
  }, []);

  const saveSession = (session) => {
    sessionStorage.setItem("migrationops_token", session.token);
    sessionStorage.setItem(
      "migrationops_user",
      JSON.stringify(session.user)
    );

    setUser(session.user);
  };

  const login = async (email, password) => {
    const response = await api.post("/auth/login", {
      email,
      password,
    });

    saveSession(response.data.data);
    return response.data.data.user;
  };

  const register = async (displayName, email, password) => {
    const response = await api.post("/auth/register", {
      displayName,
      email,
      password,
    });

    saveSession(response.data.data);
    return response.data.data.user;
  };

  const logout = () => {
    sessionStorage.removeItem("migrationops_token");
    sessionStorage.removeItem("migrationops_user");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        isAuthenticated: Boolean(user),
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
