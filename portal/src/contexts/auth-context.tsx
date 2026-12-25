"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { api, getCsrfState } from "@/lib/api";

type User = {
  id: string;
  email: string;
  role: "STUDENT" | "ADMIN" | "TRAINER" | "RECRUITER";
  name?: string;
  photoUrl?: string;
  mustChangePassword?: boolean;
  isCoordinator?: boolean;
  coordinatorRole?: string | null;
  staffRole?: string | null;
  staffPost?: string | null;
  staffPermissions?: string[];
  staffDepartment?: string | null;
};

type AuthContextType = {
  user: User | null;
  login: (user: User) => void;
  logout: () => Promise<void>;
  refreshSession: () => Promise<User | null>;
  updateUser: (user: Partial<User>) => void;
  isAuthenticated: boolean;
  isLoading: boolean;
  isLoggingOut: boolean;
};

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const PUBLIC_UNAUTH_ROUTES = new Set([
  "/",
  "/login",
  "/forgot-password",
  "/reset-password",
  "/offline",
]);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const router = useRouter();
  const pathname = usePathname();
  const hasFetchedRef = useRef(false);

  const refreshSession = async () => {
    try {
      const userData = await api.get("/auth/me", { skipRedirect: true });
      setUser(userData);
      hasFetchedRef.current = true;
      return userData;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (PUBLIC_UNAUTH_ROUTES.has(pathname)) {
      setIsLoading(false);
      return;
    }
    if (hasFetchedRef.current || user) {
      setIsLoading(false);
      return;
    }
    void refreshSession();
  }, [pathname, user]);

  // Pre-warm CSRF token in the background once authenticated so mutations don't block
  useEffect(() => {
    if (user) {
      void getCsrfState().catch(() => {});
    }
  }, [user]);

  const login = (nextUser: User) => {
    api.clearCache();
    hasFetchedRef.current = true;
    setUser(nextUser);
    setIsLoading(false);
  };

  const updateUser = (updatedFields: Partial<User>) => {
    setUser((currentUser) => {
      if (!currentUser) return currentUser;
      return { ...currentUser, ...updatedFields };
    });
  };

  const logout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    api.clearCache();

    try {
      await api.post("/auth/logout", {}, { skipRedirect: true });
    } catch (error: any) {
      if (error?.code === "CSRF_INVALID" || error?.status === 403) {
        try {
          await getCsrfState(true);
          await api.post("/auth/logout", {}, { skipRedirect: true });
        } catch {
          // Ignore retry failure and continue clearing client state.
        }
      }
    } finally {
      hasFetchedRef.current = false;
      setUser(null);
      window.location.replace("/login");
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        login,
        logout,
        refreshSession,
        updateUser,
        isAuthenticated: !!user,
        isLoading,
        isLoggingOut,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }

  return context;
}
