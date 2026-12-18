import type {
  Address,
  NotificationPreferences,
  Order,
  Review,
  ShoppingList,
  Subscription,
  SupportTicket,
  User,
  Wallet,
} from '../types';

/** Everything the local demo adapter persists, in one versioned document. */
export interface LocalState {
  version: 2;
  cart: { lines: { productId: number; variantId: string; quantity: number }[]; couponCode: string | null };
  wishlist: number[];
  /** Remaining stock per variant id, after demo orders. Missing = seed stock. */
  stock: Record<string, number>;
  /** Booked units per slot id. */
  slotBookings: Record<string, number>;
  users: User[];
  sessionUserId: string | null;
  reviews: Review[];
  newsletter: { email: string; consentAt: string }[];
  idempotency: Record<string, string>; // key -> order id
  perUser: Record<string, UserData>;
}

export interface UserData {
  addresses: Address[];
  orders: Order[];
  subscriptions: Subscription[];
  wallet: Wallet;
  lists: ShoppingList[];
  notifications: NotificationPreferences;
  tickets: SupportTicket[];
}

const KEY = 'farmora:v2:state';

export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function memoryStore(): KeyValueStore {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

export function browserStore(): KeyValueStore {
  try {
    const probe = '__farmora_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return memoryStore();
  }
}

export function emptyState(): LocalState {
  return {
    version: 2,
    cart: { lines: [], couponCode: null },
    wishlist: [],
    stock: {},
    slotBookings: {},
    users: [],
    sessionUserId: null,
    reviews: [],
    newsletter: [],
    idempotency: {},
    perUser: {},
  };
}

export function newUserData(referralCode: string): UserData {
  return {
    addresses: [],
    orders: [],
    subscriptions: [],
    wallet: {
      points: 120,
      credit: 0,
      referralCode,
      transactions: [
        {
          id: 'welcome',
          createdAt: new Date().toISOString(),
          type: 'EARN',
          points: 120,
          credit: 0,
          description: 'Welcome points (demo)',
        },
      ],
    },
    lists: [],
    notifications: { orderUpdates: true, offers: false, harvestNotes: true },
    tickets: [],
  };
}

export class LocalDb {
  private state: LocalState;
  constructor(private readonly store: KeyValueStore) {
    this.state = this.load();
  }

  private load(): LocalState {
    try {
      const raw = this.store.getItem(KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as LocalState;
        if (parsed?.version === 2) return { ...emptyState(), ...parsed };
      }
    } catch {
      /* corrupted storage: start fresh */
    }
    const fresh = emptyState();
    migrateLegacy(this.store, fresh);
    return fresh;
  }

  read(): LocalState {
    return this.state;
  }

  /** Applies a mutation and persists it. Mutations run synchronously, so they are atomic within a tab. */
  write<T>(fn: (s: LocalState) => T): T {
    const result = fn(this.state);
    try {
      this.store.setItem(KEY, JSON.stringify(this.state));
    } catch {
      /* storage full or unavailable: keep in memory */
    }
    return result;
  }

  reset() {
    this.state = emptyState();
    this.store.removeItem(KEY);
  }
}

/**
 * Brings over the basket, saved picks and PIN from the original single-file
 * storefront (keys `fm-*`), so returning shoppers keep their basket.
 */
function migrateLegacy(store: KeyValueStore, state: LocalState) {
  const read = <T>(k: string): T | null => {
    try {
      const v = store.getItem(k);
      return v ? (JSON.parse(v) as T) : null;
    } catch {
      return null;
    }
  };
  const cart = read<Record<string, number>>('fm-cart');
  if (cart && typeof cart === 'object') {
    for (const [key, qty] of Object.entries(cart)) {
      const [id, unit] = key.split('|');
      const productId = Number(id);
      const quantity = Math.max(0, Math.floor(Number(qty) || 0));
      if (!productId || !quantity) continue;
      const label = unit ? decodeURIComponent(unit) : null;
      state.cart.lines.push({
        productId,
        variantId: label ? legacyVariantId(productId, label) : '',
        quantity,
      });
    }
  }
  const wish = read<number[]>('fm-wish');
  if (Array.isArray(wish)) state.wishlist = wish.filter((n) => Number.isInteger(n));
}

export function legacyVariantId(productId: number, label: string) {
  return `${productId}-${label.toLowerCase().replace(/[^a-z0-9]+/g, '')}`;
}
