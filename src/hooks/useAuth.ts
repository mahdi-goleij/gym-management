"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { apiClient } from "@/lib/api/client";
import { APP_ROUTES } from "@/lib/constants";
import type { User } from "@/types";

export function useAuth() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const me = await apiClient.get<User>("/api/auth/me");
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    apiClient
      .get<User>("/api/auth/me")
      .then((me) => {
        if (!active) return;
        setUser(me);
        setIsLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setUser(null);
        setIsLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const logout = useCallback(async () => {
    try {
      await apiClient.post("/api/auth/logout");
    } finally {
      setUser(null);
      router.replace(APP_ROUTES.login);
      router.refresh();
    }
  }, [router]);

  return { user, isLoading, refreshUser, logout };
}
