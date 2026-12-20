/**
 * Data contracts shared by the storefront and the FARMORA API (`/api/v1`).
 *
 * These types describe what the UI expects from the backend. The local demo
 * adapter (src/api/local) and the HTTP adapter (src/api/http.ts) both return
 * exactly these shapes, so the UI never knows which one is active.
 *
 * Money values are whole or fractional rupees (INR) as numbers on the client.
 * The backend stores money as DECIMAL; the HTTP adapter is the place to map
 * decimal strings to numbers if the API returns strings.
 */

export type ISODate = string; // YYYY-MM-DD
export type ISODateTime = string; // UTC, e.g. 2026-12-18T10:00:00Z

export interface Page<T> {
  items: T[];
  page: number;
  size: number;
  totalItems: number;
  totalPages: number;
}

/* ---------- Catalogue ---------- */

export interface Category {
  slug: string;
  name: string;
  description: string;
  image: string;
}

export interface ProductVariant {
  id: string;
  sku: string;
  label: string; // e.g. "500 g"
  price: number;
  mrp: number;
  stock: number; // sellable packs
}

export type StockStatus = 'IN_STOCK' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface Product {
  id: number;
  slug: string;
  name: string;
  /** Name in the local language (Hindi), when the catalogue has one. */
  localName?: string;
  /** Extra words that should find this product in search (transliterations, local names). */
  searchTerms?: string[];
  categorySlug: string;
  categoryName: string;
  badge: string;
  description: string;
  image: string;
  imageAlt: string;
  origin: string;
  storage: string;
  featured: boolean;
  defaultVariantId: string;
  variants: ProductVariant[];
  stockStatus: StockStatus;
  /** Lowest price across in-stock variants (or all variants when none are in stock). */
  fromPrice: number;
  fromMrp: number;
}

export type ProductSort = 'featured' | 'price_asc' | 'price_desc' | 'name';

export interface ProductQuery {
  q?: string;
  category?: string;
  sort?: ProductSort;
  inStock?: boolean;
  page?: number;
  size?: number;
}

export interface SearchSuggestion {
  productId: number;
  slug: string;
  name: string;
  localName?: string;
  categoryName: string;
  fromPrice: number;
  image: string;
}

/* ---------- Farms & traceability ---------- */

export interface Farm {
  slug: string;
  name: string;
  area: string;
  crops: string[];
  image: string;
  description: string;
  /** True only when FARMORA operations have verified the profile. */
  verified: boolean;
}

export type BatchStatus =
  'ILLUSTRATIVE' | 'HARVESTED' | 'QUALITY_CHECKED' | 'PACKED' | 'SOLD_OUT' | 'EXPIRED';

export interface Batch {
  batchNumber: string;
  productId: number;
  productName: string;
  productSlug: string;
  image: string;
  originLabel: string;
  farmSlug: string | null;
  harvestDate: ISODate | null;
  packedDate: ISODate | null;
  bestBefore: string | null;
  qualityCheck: 'PENDING' | 'PASSED' | 'FAILED' | null;
  status: BatchStatus;
  storage: string;
  /** Never true unless the batch passed FARMORA's verification workflow. */
  verified: boolean;
}

export interface HarvestCalendarEntry {
  month: string;
  crops: string;
}

/* ---------- Content ---------- */

export interface Recipe {
  slug: string;
  name: string;
  minutes: number;
  difficulty: 'Easy' | 'Medium';
  description: string;
  image: string;
  steps: string[];
  ingredients: { productId: number; note?: string }[];
}

export interface Bundle {
  slug: string;
  name: string;
  description: string;
  image: string;
  /** Indicative price of the curated basket (sum of its default packs). */
  price: number;
  items: { productId: number; variantId: string; quantity: number }[];
}

/* ---------- Cart & pricing ---------- */

export interface CartLine {
  id: string; // productId:variantId
  productId: number;
  productSlug: string;
  variantId: string;
  name: string;
  variantLabel: string;
  image: string;
  unitPrice: number;
  unitMrp: number;
  quantity: number;
  maxQuantity: number;
  lineTotal: number;
}

export interface Pricing {
  itemCount: number;
  subtotal: number;
  mrpTotal: number;
  discount: number;
  deliveryFee: number;
  handlingFee: number;
  total: number;
  freeDeliveryThreshold: number;
  amountToFreeDelivery: number;
  couponCode: string | null;
}

export interface Cart {
  lines: CartLine[];
  pricing: Pricing;
  couponCode: string | null;
  couponMessage: string | null;
}

/* ---------- Delivery ---------- */

export interface Serviceability {
  pin: string;
  serviceable: boolean;
  zoneName: string | null;
  sameDayAvailable: boolean;
  minimumOrder: number;
  message: string;
}

export interface DeliverySlot {
  id: string; // `${date}_${window}`
  date: ISODate;
  label: string; // "7 AM – 10 AM"
  startHour: number;
  endHour: number;
  capacity: number;
  remaining: number;
  available: boolean;
  sameDay: boolean;
}

/* ---------- Account ---------- */

export type Role = 'CUSTOMER' | 'ADMIN';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  language: 'English' | 'हिन्दी' | 'मराठी';
  roles: Role[];
  createdAt: ISODateTime;
}

export interface Session {
  user: User;
  /** Present in HTTP mode. The refresh token lives in an httpOnly cookie, never in JS. */
  accessToken: string | null;
  demo: boolean;
}

export interface Address {
  id: string;
  label: 'Home' | 'Work' | 'Other';
  name: string;
  phone: string;
  line1: string;
  landmark: string;
  city: string;
  pin: string;
  isDefault: boolean;
}

export type AddressInput = Omit<Address, 'id' | 'isDefault'> & { isDefault?: boolean };

export interface NotificationPreferences {
  orderUpdates: boolean;
  offers: boolean;
  harvestNotes: boolean;
}

export interface WalletTransaction {
  id: string;
  createdAt: ISODateTime;
  type: 'EARN' | 'REDEEM' | 'CREDIT' | 'DEBIT';
  points: number;
  credit: number;
  description: string;
}

export interface Wallet {
  points: number;
  credit: number;
  referralCode: string;
  transactions: WalletTransaction[];
}

export interface ShoppingList {
  id: string;
  name: string;
  createdAt: ISODateTime;
  items: { productId: number; variantId: string; quantity: number }[];
}

/* ---------- Orders ---------- */

export type OrderStatus =
  | 'CREATED'
  | 'PAYMENT_PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'REFUND_PENDING'
  | 'REFUNDED';

export type PaymentMethod = 'COD' | 'ONLINE';

export interface OrderItem {
  productId: number;
  productSlug: string;
  variantId: string;
  sku: string;
  name: string;
  variantLabel: string;
  image: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  createdAt: ISODateTime;
  status: OrderStatus;
  items: OrderItem[];
  pricing: Pricing;
  address: Omit<Address, 'id' | 'isDefault'>;
  slot: { id: string; date: ISODate; label: string };
  paymentMethod: PaymentMethod;
  paymentStatus: 'NOT_REQUIRED' | 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
  note: string;
  statusHistory: { status: OrderStatus; at: ISODateTime; note?: string }[];
  demo: boolean;
}

export interface PlaceOrderInput {
  addressId?: string;
  address?: AddressInput;
  slotId: string;
  paymentMethod: PaymentMethod;
  note?: string;
}

export interface CheckoutConfig {
  codEnabled: boolean;
  onlinePaymentsEnabled: boolean;
  demo: boolean;
}

/* ---------- Subscriptions (Daily Basket) ---------- */

export type Frequency = 'DAILY' | 'ALTERNATE_DAYS' | 'WEEKLY';
export type SubscriptionStatus = 'ACTIVE' | 'PAUSED' | 'CANCELLED';

export interface SubscriptionItem {
  productId: number;
  variantId: string;
  quantity: number;
}

export interface Subscription {
  id: string;
  name: string;
  frequency: Frequency;
  weekday: number; // 0 = Sunday, used for WEEKLY
  slotLabel: string;
  householdSize: number;
  addressId: string | null;
  items: SubscriptionItem[];
  status: SubscriptionStatus;
  estimatedTotal: number;
  nextDelivery: ISODate | null;
  skippedDates: ISODate[];
  createdAt: ISODateTime;
  history: { at: ISODateTime; event: string }[];
}

export interface SubscriptionInput {
  name: string;
  frequency: Frequency;
  weekday: number;
  slotLabel: string;
  householdSize: number;
  addressId: string | null;
  items: SubscriptionItem[];
}

/* ---------- Engagement ---------- */

export interface Review {
  id: string;
  productId: number;
  authorName: string;
  rating: number;
  text: string;
  status: 'PENDING' | 'PUBLISHED' | 'REJECTED';
  createdAt: ISODateTime;
}

export interface SupportTicket {
  id: string;
  reference: string;
  topic: string;
  message: string;
  orderNumber: string | null;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  createdAt: ISODateTime;
}

/* ---------- Errors ---------- */

export interface ApiErrorBody {
  status: number;
  code: string;
  message: string;
  fieldErrors?: Record<string, string>;
  requestId?: string;
}
