import { useState, useEffect, useCallback } from "react";
import { authAPI } from "@/services/api";

interface User {
  id: number;
  phone: string;
  name: string;
  role: string;
  status: string;
}

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem("token");
    if (!token) {
      setIsLoading(false);
      return;
    }
    try {
      const data = await authAPI.me();
      setUser(data);
    } catch {
      localStorage.removeItem("token");
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (phone: string, password: string) => {
    const data = await authAPI.login({ phone, password });
    localStorage.setItem("token", data.token);
    setUser(data.user);
    return data;
  };

  const register = async (body: { phone: string; name: string; id_card: string; password: string }) => {
    return authAPI.register(body);
  };

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
    window.location.reload();
  };

  return { user, isLoading, login, register, logout, isAdmin: user?.role === "admin" };
}
