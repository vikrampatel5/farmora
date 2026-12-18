import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';

type Panel = 'cart' | 'wishlist' | 'pin' | 'search' | null;

interface UiState {
  panel: Panel;
  openCart: () => void;
  openWishlist: () => void;
  openPin: () => void;
  openSearch: () => void;
  close: () => void;
}

const UiContext = createContext<UiState | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const openCart = useCallback(() => setPanel('cart'), []);
  const openWishlist = useCallback(() => setPanel('wishlist'), []);
  const openPin = useCallback(() => setPanel('pin'), []);
  const openSearch = useCallback(() => setPanel('search'), []);
  const close = useCallback(() => setPanel(null), []);
  const value = useMemo(
    () => ({ panel, openCart, openWishlist, openPin, openSearch, close }),
    [panel, openCart, openWishlist, openPin, openSearch, close],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi must be used inside UiProvider');
  return ctx;
}
