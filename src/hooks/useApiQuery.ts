"use client";

import { useCallback, useEffect, useState } from "react";
import { apiClient, ApiClientError } from "@/lib/api/client";

export interface UseApiQueryResult<T> {
  data: T | null;
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useApiQuery<T>(url: string | null): UseApiQueryResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(Boolean(url));
  const [error, setError] = useState<string | null>(null);

  const refetch = useCallback(async () => {
    if (!url) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const result = await apiClient.get<T>(url);
      setData(result);
    } catch (err) {
      const message =
        err instanceof ApiClientError ? err.message : "دریافت اطلاعات با خطا مواجه شد.";
      setError(message);
    } finally {
      setIsLoading(false);
    }
  }, [url]);

  useEffect(() => {
    if (!url) return;
    let active = true;

    apiClient
      .get<T>(url)
      .then((result) => {
        if (!active) return;
        setData(result);
        setError(null);
        setIsLoading(false);
      })
      .catch((err: unknown) => {
        if (!active) return;
        const message =
          err instanceof ApiClientError ? err.message : "دریافت اطلاعات با خطا مواجه شد.";
        setError(message);
        setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [url]);

  return { data, isLoading, error, refetch, setData };
}
