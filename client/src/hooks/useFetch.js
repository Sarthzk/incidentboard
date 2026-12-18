import { useEffect, useState } from 'react';
import { api } from '../api/client';

// Loads a URL and reports { data, loading, error }. It loads again when the url changes
// or when reload() is called. Pass null to skip loading.
export function useFetch(url) {
  const [state, setState] = useState({ data: null, loading: Boolean(url), error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!url) return;
    let cancelled = false; // ignore answers that arrive after the page moved on
    api
      .get(url)
      .then((body) => !cancelled && setState({ data: body, loading: false, error: null }))
      .catch((error) => !cancelled && setState({ data: null, loading: false, error }));
    return () => {
      cancelled = true;
    };
  }, [url, version]);

  return { ...state, reload: () => setVersion((v) => v + 1) };
}
