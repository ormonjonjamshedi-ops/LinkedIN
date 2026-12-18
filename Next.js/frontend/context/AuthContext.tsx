"use client";

import { createContext, useContext, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { tokenKey, useMe } from "@/lib/api";
import type { Person } from "@/lib/types";

export type LoginResult = { token: string; user: Person };
type Session = {
  user: Person | null;
  loading: boolean;
  error: Error | null;
  retry: () => void;
  login: (result: LoginResult) => void;
  logout: () => void;
};

const AuthContext = createContext<Session | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // Маълумоти корбар танҳо дар кеши TanStack Query нигоҳ дошта мешавад.
  const me = useMe();
  const client = useQueryClient();

  function login({ token, user }: LoginResult) {
    localStorage.setItem(tokenKey, token);
    client.setQueryData(["me"], user);
  }

  function logout() {
    localStorage.removeItem(tokenKey);
    client.clear();
    window.location.replace("/login");
  }

  // Агар ҳисоб дар равзанаи дигар иваз шавад, сессияро аз нав мехонем.
  useEffect(() => {
    function syncAccount(event: StorageEvent) {
      if (event.key === tokenKey || event.key === null) window.location.replace("/");
    }
    window.addEventListener("storage", syncAccount);
    return () => window.removeEventListener("storage", syncAccount);
  }, []);

  const session = {
    user: me.data ?? null,
    loading: me.isPending,
    error: me.error,
    retry: me.refetch,
    login,
    logout,
  };
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth requires AuthProvider");
  return auth;
}
