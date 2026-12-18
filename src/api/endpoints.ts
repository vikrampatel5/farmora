/**
 * Every call the storefront makes to the FARMORA API, grouped by domain.
 * UI code imports from here (usually via hooks) and never calls fetch directly.
 */
import { getTransport } from './client';
import type { ApiRequest } from './transport';
import type {
  Address,
  AddressInput,
  Batch,
  Bundle,
  Cart,
  Category,
  CheckoutConfig,
  DeliverySlot,
  Farm,
  HarvestCalendarEntry,
  NotificationPreferences,
  Order,
  Page,
  PlaceOrderInput,
  Product,
  ProductQuery,
  Recipe,
  Review,
  SearchSuggestion,
  Serviceability,
  Session,
  ShoppingList,
  Subscription,
  SubscriptionInput,
  SupportTicket,
  User,
  Wallet,
} from './types';

const call = <T>(req: ApiRequest) => getTransport().request<T>(req);
const get = <T>(path: string, query?: ApiRequest['query'], signal?: AbortSignal) =>
  call<T>({ method: 'GET', path, query, signal });
const post = <T>(path: string, body?: unknown, idempotencyKey?: string) =>
  call<T>({ method: 'POST', path, body: body ?? {}, idempotencyKey });
const put = <T>(path: string, body?: unknown) => call<T>({ method: 'PUT', path, body: body ?? {} });
const patch = <T>(path: string, body: unknown) => call<T>({ method: 'PATCH', path, body });
const del = <T>(path: string) => call<T>({ method: 'DELETE', path });
const enc = encodeURIComponent;

export const catalogApi = {
  categories: () => get<Category[]>('/categories'),
  products: (q: ProductQuery = {}, signal?: AbortSignal) => get<Page<Product>>('/products', { ...q }, signal),
  featured: () => get<Product[]>('/products/featured'),
  product: (idOrSlug: string | number) => get<Product>(`/products/${enc(String(idOrSlug))}`),
  suggestions: (q: string, signal?: AbortSignal) =>
    get<SearchSuggestion[]>('/products/suggestions', { q }, signal),
  recommendations: (id: number) =>
    get<{ similar: Product[]; boughtTogether: Product[] }>(`/products/${id}/recommendations`),
};

export const contentApi = {
  bundles: () => get<Bundle[]>('/bundles'),
  recipes: () => get<Recipe[]>('/recipes'),
  recipe: (slug: string) => get<Recipe>(`/recipes/${enc(slug)}`),
};

export const farmsApi = {
  list: () => get<Farm[]>('/farms'),
  get: (slug: string) => get<Farm>(`/farms/${enc(slug)}`),
  harvestCalendar: () => get<HarvestCalendarEntry[]>('/farms/harvest-calendar'),
  batches: (farm?: string) => get<Batch[]>('/batches', { farm }),
  batch: (batchNumber: string) => get<Batch>(`/batches/${enc(batchNumber)}`),
};

export const cartApi = {
  get: () => get<Cart>('/cart'),
  add: (productId: number, variantId?: string, quantity = 1) =>
    post<Cart>('/cart/items', { productId, variantId, quantity }),
  addMany: (items: { productId: number; variantId?: string; quantity: number }[]) =>
    post<{ cart: Cart; skipped: string[] }>('/cart/items/bulk', { items }),
  update: (lineId: string, change: { quantity?: number; variantId?: string }) =>
    patch<Cart>(`/cart/items/${enc(lineId)}`, change),
  remove: (lineId: string) => del<Cart>(`/cart/items/${enc(lineId)}`),
  applyCoupon: (code: string) => put<Cart>('/cart/coupon', { code }),
  removeCoupon: () => del<Cart>('/cart/coupon'),
};

export const wishlistApi = {
  list: () => get<number[]>('/wishlist'),
  add: (productId: number) => put<number[]>(`/wishlist/${productId}`),
  remove: (productId: number) => del<number[]>(`/wishlist/${productId}`),
};

export const deliveryApi = {
  serviceability: (pin: string) => get<Serviceability>('/delivery/serviceability', { pin }),
  slots: (pin: string) => get<DeliverySlot[]>('/delivery/slots', { pin }),
};

export const authApi = {
  session: () => get<Session | null>('/auth/session'),
  login: (email: string, password: string) => post<Session>('/auth/login', { email, password }),
  register: (name: string, email: string, password: string) =>
    post<Session>('/auth/register', { name, email, password }),
  logout: () => post<void>('/auth/logout'),
  requestPasswordReset: (email: string) => post<{ message: string }>('/auth/password-reset', { email }),
};

export const accountApi = {
  me: () => get<User>('/me'),
  updateMe: (change: Partial<Pick<User, 'name' | 'phone' | 'language'>>) => patch<User>('/me', change),
  deleteMe: () => del<void>('/me'),
  addresses: () => get<Address[]>('/me/addresses'),
  addAddress: (a: AddressInput) => post<Address>('/me/addresses', a),
  removeAddress: (id: string) => del<Address[]>(`/me/addresses/${enc(id)}`),
  setDefaultAddress: (id: string) => post<Address[]>(`/me/addresses/${enc(id)}/default`),
  notifications: () => get<NotificationPreferences>('/me/notification-preferences'),
  saveNotifications: (p: NotificationPreferences) =>
    put<NotificationPreferences>('/me/notification-preferences', p),
  wallet: () => get<Wallet>('/me/wallet'),
  redeemPoints: () => post<Wallet>('/me/wallet/redeem'),
  lists: () => get<ShoppingList[]>('/me/lists'),
  createList: (name: string, fromCart = true) => post<ShoppingList>('/me/lists', { name, fromCart }),
  deleteList: (id: string) => del<ShoppingList[]>(`/me/lists/${enc(id)}`),
};

export const ordersApi = {
  config: () => get<CheckoutConfig>('/checkout/config'),
  place: (input: PlaceOrderInput, idempotencyKey: string) => post<Order>('/orders', input, idempotencyKey),
  list: (page = 0) => get<Page<Order>>('/orders', { page }),
  get: (id: string) => get<Order>(`/orders/${enc(id)}`),
  cancel: (id: string) => post<Order>(`/orders/${enc(id)}/cancel`),
  /** Demo mode only: simulates the warehouse moving the order forward. */
  demoAdvance: (id: string) => post<Order>(`/demo/orders/${enc(id)}/advance`),
};

export const subscriptionsApi = {
  list: () => get<Subscription[]>('/subscriptions'),
  create: (input: SubscriptionInput) => post<Subscription>('/subscriptions', input),
  update: (id: string, input: SubscriptionInput) => put<Subscription>(`/subscriptions/${enc(id)}`, input),
  pause: (id: string) => post<Subscription>(`/subscriptions/${enc(id)}/pause`),
  resume: (id: string) => post<Subscription>(`/subscriptions/${enc(id)}/resume`),
  skipNext: (id: string) => post<Subscription>(`/subscriptions/${enc(id)}/skip-next`),
  cancel: (id: string) => post<Subscription>(`/subscriptions/${enc(id)}/cancel`),
};

export const engagementApi = {
  reviews: (productId: number) =>
    get<{ published: Review[]; mine: Review[] }>(`/products/${productId}/reviews`),
  submitReview: (productId: number, r: { authorName: string; rating: number; text: string }) =>
    post<Review>(`/products/${productId}/reviews`, r),
  tickets: () => get<SupportTicket[]>('/support/tickets'),
  createTicket: (t: { topic: string; message: string; orderNumber?: string }) =>
    post<SupportTicket>('/support/tickets', t),
  subscribeNewsletter: (email: string, consent: boolean) =>
    post<{ message: string }>('/newsletter/subscriptions', { email, consent }),
};
