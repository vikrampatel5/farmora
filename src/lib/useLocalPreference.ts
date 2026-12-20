import { useCallback, useSyncExternalStore } from 'react';

/**
 * Small, non-business preferences that are fine to keep on the device
 * (chosen PIN code, recently viewed products). Business data goes through the API.
 */
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function read<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? fallback : (JSON.parse(raw) as T);
  } catch {
    return fallback;
  }
}

const cache = new Map<string, { raw: string | null; value: unknown }>();

export function useLocalPreference<T>(key: string, fallback: T): [T, (next: T) => void] {
  const subscribe = useCallback(
    (cb: () => void) => {
      listeners.add(cb);
      const onStorage = (e: StorageEvent) => e.key === key && cb();
      window.addEventListener('storage', onStorage);
      return () => {
        listeners.delete(cb);
        window.removeEventListener('storage', onStorage);
      };
    },
    [key],
  );
  const getSnapshot = useCallback(() => {
    let raw: string | null = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch {
      /* ignore */
    }
    const hit = cache.get(key);
    if (hit && hit.raw === raw) return hit.value as T;
    const value = raw === null ? fallback : read(key, fallback);
    cache.set(key, { raw, value });
    return value;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  const value = useSyncExternalStore(subscribe, getSnapshot, () => fallback);
  const set = useCallback(
    (next: T) => {
      try {
        window.localStorage.setItem(key, JSON.stringify(next));
      } catch {
        /* ignore */
      }
      emit();
    },
    [key],
  );
  return [value, set];
}
