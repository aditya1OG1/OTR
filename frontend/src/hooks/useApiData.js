import { useCallback, useEffect, useRef, useState } from "react";

export function useApiData(loader, { interval = 0, deps = [] } = {}) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [lastLoadedAt, setLastLoadedAt] = useState(null);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const refresh = useCallback(async () => {
    try {
      const result = await loaderRef.current();
      setData(result);
      setError("");
      setLastLoadedAt(new Date());
    } catch (err) {
      if (err.name !== "AbortError" && err.status !== 401) setError(err.message || String(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    refresh();
    if (!interval) return undefined;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, interval);
    return () => window.clearInterval(timer);
  }, [refresh, interval, ...deps]);

  return { data, error, loading, refresh, lastLoadedAt };
}
