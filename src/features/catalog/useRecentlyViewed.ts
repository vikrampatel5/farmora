import { useCallback } from 'react';
import { useLocalPreference } from '@/lib/useLocalPreference';

const KEY = 'farmora:recently-viewed';

export function useRecentlyViewed() {
  const [ids, setIds] = useLocalPreference<number[]>(KEY, []);
  const track = useCallback(
    (id: number) => setIds([id, ...ids.filter((x) => x !== id)].slice(0, 8)),
    [ids, setIds],
  );
  return { ids, track };
}
