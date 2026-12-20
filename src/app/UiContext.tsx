import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Product } from '@/api/types';

type Panel = 'cart' | 'wishlist' | 'pin' | 'search' | null;

interface UiState {
  panel: Panel;
  openCart: () => void;
  openWishlist: () => void;
  openPin: () => void;
  openSearch: () => void;
  close: () => void;
  /** Product shown in the quick view sheet, if any. */
  quickView: Product | null;
  openQuickView: (p: Product) => void;
  closeQuickView: () => void;
}

const UiContext = createContext<UiState | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [panel, setPanel] = useState<Panel>(null);
  const openCart = useCallback(() => setPanel('cart'), []);
  const openWishlist = useCallback(() => setPanel('wishlist'), []);
  const openPin = useCallback(() => setPanel('pin'), []);
  const openSearch = useCallback(() => setPanel('search'), []);
  const close = useCallback(() => setPanel(null), []);
  const [quickView, setQuickView] = useState<Product | null>(null);
  const openQuickView = useCallback((p: Product) => setQuickView(p), []);
  const closeQuickView = useCallback(() => setQuickView(null), []);
  const value = useMemo(
    () => ({
      panel,
      openCart,
      openWishlist,
      openPin,
      openSearch,
      close,
      quickView,
      openQuickView,
      closeQuickView,
    }),
    [panel, openCart, openWishlist, openPin, openSearch, close, quickView, openQuickView, closeQuickView],
  );
  return <UiContext.Provider value={value}>{children}</UiContext.Provider>;
}

export function useUi() {
  const ctx = useContext(UiContext);
  if (!ctx) throw new Error('useUi must be used inside UiProvider');
  return ctx;
}
