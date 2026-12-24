import { useFocusEffect } from "expo-router";
import { useCallback, useRef, useState } from "react";

type State<T> = { data: T | null; failed: boolean; loading: boolean };

/** Loads on mount and again each time the screen gains focus. */
export function useLoad<T>(load: () => Promise<T>) {
  const [state, setState] = useState<State<T>>({ data: null, failed: false, loading: true });
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    try {
      const data = await loadRef.current();
      setState({ data, failed: false, loading: false });
    } catch {
      setState((prev) => ({ ...prev, failed: true, loading: false }));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void reload();
    }, [reload]),
  );

  const setData = useCallback((update: (data: T) => T) => {
    setState((prev) => (prev.data === null ? prev : { ...prev, data: update(prev.data) }));
  }, []);

  return { ...state, reload, setData };
}
