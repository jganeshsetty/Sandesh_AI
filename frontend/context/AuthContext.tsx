"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";

export const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

const TOKEN_KEY = "sandesh_auth_token";
const USER_KEY = "sandesh_auth_user";

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  handle: string;
  is_demo?: boolean;
  call_url?: string;
  settings?: Record<string, unknown>;
}

interface AuthContextValue {
  user: AuthUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  signup: (name: string, email: string, password: string, handle?: string) => Promise<AuthUser>;
  demoLogin: () => Promise<AuthUser>;
  logout: () => void;
  refreshUser: () => Promise<AuthUser | null>;
  authFetch: (path: string, init?: RequestInit) => Promise<Response>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function persistSession(token: string, user: AuthUser) {
  if (typeof window === "undefined") return;
  localStorage.setItem(TOKEN_KEY, token);
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}

function clearSession() {
  if (typeof window === "undefined") return;
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const logout = useCallback(() => {
    clearSession();
    setToken(null);
    setUser(null);
    if (pathname && !pathname.startsWith("/call/") && pathname !== "/" && pathname !== "/auth") {
      router.push("/auth");
    }
  }, [pathname, router]);

  const refreshUser = useCallback(async (overrideToken?: string): Promise<AuthUser | null> => {
    const activeToken = overrideToken || token || (typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null);
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await fetch(`${API_BASE}/api/auth/me`, {
        headers: { Authorization: `Bearer ${activeToken}` },
      });
      if (!res.ok) {
        if (res.status === 401) {
          clearSession();
          setToken(null);
          setUser(null);
        }
        return null;
      }
      const data: AuthUser = await res.json();
      setUser(data);
      setToken(activeToken);
      persistSession(activeToken, data);
      return data;
    } catch {
      return null;
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const savedToken = localStorage.getItem(TOKEN_KEY);
    const savedUserRaw = localStorage.getItem(USER_KEY);
    if (savedToken && savedUserRaw) {
      try {
        setToken(savedToken);
        setUser(JSON.parse(savedUserRaw));
      } catch {
        clearSession();
      }
      refreshUser(savedToken);
    } else {
      setLoading(false);
    }
  }, [refreshUser]);

  const login = useCallback(async (email: string, password: string): Promise<AuthUser> => {
    const res = await fetch(`${API_BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || "Invalid email or password");
    }
    persistSession(data.access_token, data.user);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const signup = useCallback(async (name: string, email: string, password: string, handle?: string): Promise<AuthUser> => {
    const res = await fetch(`${API_BASE}/api/auth/signup`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, password, handle: handle?.trim() || undefined }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || "Could not create account");
    }
    persistSession(data.access_token, data.user);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const demoLogin = useCallback(async (): Promise<AuthUser> => {
    const res = await fetch(`${API_BASE}/api/auth/demo-login`, {
      method: "POST",
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(data.detail || "Demo login failed");
    }
    persistSession(data.access_token, data.user);
    setToken(data.access_token);
    setUser(data.user);
    return data.user;
  }, []);

  const authFetch = useCallback(async (path: string, init: RequestInit = {}): Promise<Response> => {
    const url = path.startsWith("http") ? path : `${API_BASE}${path}`;
    const activeToken = token || (typeof window !== "undefined" ? localStorage.getItem(TOKEN_KEY) : null);
    const headers = new Headers(init.headers || {});
    if (activeToken) {
      headers.set("Authorization", `Bearer ${activeToken}`);
    }
    if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    const res = await fetch(url, { ...init, headers });
    if (res.status === 401) {
      clearSession();
      setToken(null);
      setUser(null);
      if (pathname && !pathname.startsWith("/call/") && pathname !== "/auth") {
        router.push(`/auth?redirect=${encodeURIComponent(pathname)}`);
      }
    }
    return res;
  }, [pathname, router, token]);

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, signup, demoLogin, logout, refreshUser, authFetch }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}
