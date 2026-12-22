import { useCallback, useEffect, useState } from 'react';
import { api } from './client.js';

// Loads data for a page: { data, error, loading, reload }.
// Old data stays on screen while new data loads, so the page does not flicker.
export function useApi(path, params) {
  const key = JSON.stringify(params ?? {});
  const [state, setState] = useState({ data: null, error: null, loading: true });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    setState((old) => ({ ...old, loading: true, error: null }));
    api
      .get(path, JSON.parse(key), controller.signal)
      .then((data) => setState({ data, error: null, loading: false }))
      .catch((error) => {
        if (error.name !== 'AbortError') setState((old) => ({ ...old, error, loading: false }));
      });
    return () => controller.abort();
  }, [path, key, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  return { ...state, reload };
}

// Waits until typing stops, so each letter does not call the server.
export function useDebounced(value, delay = 300) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return debounced;
}
