import { useState, useEffect } from "react";
import { apiRequest } from "../lib/api";
import type { User } from "../types";

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [emailRecovery, setEmailRecovery] = useState(true);
  const [recoveryCode, setRecoveryCode] = useState<string>();

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    apiRequest<{ user: User | null; email_recovery?: boolean }>("/api/auth/me", { signal })
      .then(data => {
        if (!signal.aborted) {
          setUser(data.user);
          setEmailRecovery(data.email_recovery !== false);
        }
      })
      .catch(() => { if (!signal.aborted) setUser(null); })
      .finally(() => { if (!signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, []);

  const login = async (email: string, password: string) => {
    const data = await apiRequest<{ user: User }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setUser(data.user);
  };

  const signup = async (email: string, password: string) => {
    const data = await apiRequest<{ user: User; recovery_code?: string }>("/api/auth/signup", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
    setRecoveryCode(data.recovery_code);
    setUser(data.user);
  };

  const logout = async () => {
    await apiRequest("/api/auth/logout", { method: "POST" });
    setUser(null);
  };

  return { user, loading, login, signup, logout, clearUser: () => setUser(null),
    emailRecovery, recoveryCode, setRecoveryCode };
}
