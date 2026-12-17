"use client";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/services/api";
/** Loads the logged-in user's prediction history with search, filter and pagination. */
export function usePredictions(q, outcome, page, pageSize = 8) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setData(await api.history({ q, outcome, page, pageSize }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load history");
    } finally {
      setLoading(false);
    }
  }, [q, outcome, page, pageSize]);
  useEffect(() => {
    load();
  }, [load]);
  return { data, loading, error, reload: load };
}
