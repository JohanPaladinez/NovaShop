import { useCallback, useEffect, useState } from 'react';

export function useRemoteData(load) {
  const [revision, setRevision] = useState(0);
  const [state, setState] = useState({ data: null, error: '', loading: true });
  const reload = useCallback(() => {
    setState(previous => ({ ...previous, error: '', loading: true }));
    setRevision(value => value + 1);
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      data => {
        if (!controller.signal.aborted) setState({ data, error: '', loading: false });
      },
      error => {
        if (!controller.signal.aborted) {
          setState(previous => ({ ...previous, error: error.message, loading: false }));
        }
      },
    );
    return () => controller.abort();
  }, [load, revision]);

  return { ...state, reload };
}
