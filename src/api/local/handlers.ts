import {
  bundles as bundleSeeds,
  categories,
  farms,
  harvestCalendar,
  productFarm,
  recipes,
  seedProducts,
} from '@/data/seed';
import { addDays, istDate, weekdayOf } from '@/lib/dates';
import { uid } from '@/lib/id';
import { fail } from '../errors';
import type { HttpMethod } from '../transport';
import type {
  Address,
  AddressInput,
  Batch,
  Bundle,
  Cart,
  CartLine,
  CheckoutConfig,
  Order,
  OrderStatus,
  Page,
  PlaceOrderInput,
  Product,
  ProductQuery,
  Review,
  SearchSuggestion,
  Session,
  ShoppingList,
  Subscription,
  SubscriptionInput,
  SupportTicket,
  User,
} from '../types';
import { allProducts, findProduct } from './catalog';
import { newUserData, type LocalDb, type LocalState, type UserData } from './db';
import { checkServiceability, listSlots } from './delivery';
import { priceLines } from './pricing';

export interface Ctx {
  params: Record<string, string>;
  query: Record<string, string>;
  body: unknown;
  idempotencyKey?: string;
  db: LocalDb;
  now: Date;
}

type Handler = (ctx: Ctx) => unknown;
export const routes: { method: HttpMethod; pattern: string; handler: Handler }[] = [];
const on = (method: HttpMethod, pattern: string, handler: Handler) =>
  routes.push({ method, pattern, handler });

/* ---------------- helpers ---------------- */

const products = (s: LocalState) => allProducts(s.stock);

function currentUser(s: LocalState): User | null {
  return s.users.find((u) => u.id === s.sessionUserId) ?? null;
}

function requireUser(ctx: Ctx): { user: User; data: UserData } {
  const s = ctx.db.read();
  const user = currentUser(s);
  if (!user) throw fail(401, 'UNAUTHENTICATED', 'Please sign in to continue.');
  s.perUser[user.id] ??= newUserData(referralFor(user));
  return { user, data: s.perUser[user.id]! };
}

const referralFor = (u: Pick<User, 'name' | 'id'>) =>
  `FARMORA-${
    (u.name.split(' ')[0] ?? 'FRIEND')
      .toUpperCase()
      .replace(/[^A-Z]/g, '')
      .slice(0, 8) || 'FRIEND'
  }${u.id.slice(-3).toUpperCase()}`;

function body<T>(ctx: Ctx): T {
  if (!ctx.body || typeof ctx.body !== 'object') throw fail(400, 'BAD_REQUEST', 'Request body is required.');
  return ctx.body as T;
}

function validate(rules: Record<string, [boolean, string]>) {
  const fieldErrors: Record<string, string> = {};
  for (const [field, [ok, msg]] of Object.entries(rules)) if (!ok) fieldErrors[field] = msg;
  if (Object.keys(fieldErrors).length)
    throw fail(422, 'VALIDATION_FAILED', 'Please check the highlighted fields.', fieldErrors);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE = /^[6-9][0-9]{9}$/;
const PIN = /^[1-9][0-9]{5}$/;

function paginate<T>(items: T[], page = 0, size = 24): Page<T> {
  const safeSize = Math.min(Math.max(1, size), 100);
  const start = page * safeSize;
  return {
    items: items.slice(start, start + safeSize),
    page,
    size: safeSize,
    totalItems: items.length,
    totalPages: Math.max(1, Math.ceil(items.length / safeSize)),
  };
}

function resolveVariant(s: LocalState, productId: number, variantId?: string) {
  const product = findProduct(s.stock, productId);
  if (!product) throw fail(404, 'PRODUCT_NOT_FOUND', 'That product is no longer available.');
  const variant =
    product.variants.find((v) => v.id === variantId) ??
    product.variants.find((v) => v.id === product.defaultVariantId)!;
  return { product, variant };
}

function buildCart(s: LocalState, now: Date): Cart {
  const lines: CartLine[] = [];
  for (const l of s.cart.lines) {
    const product = findProduct(s.stock, l.productId);
    const variant =
      product?.variants.find((v) => v.id === l.variantId) ??
      product?.variants.find((v) => v.id === product.defaultVariantId);
    if (!product || !variant) continue;
    const quantity = Math.min(l.quantity, Math.max(variant.stock, 0));
    if (quantity <= 0) continue;
    lines.push({
      id: `${product.id}:${variant.id}`,
      productId: product.id,
      productSlug: product.slug,
      variantId: variant.id,
      name: product.name,
      variantLabel: variant.label,
      image: product.image,
      unitPrice: variant.price,
      unitMrp: variant.mrp,
      quantity,
      maxQuantity: variant.stock,
      lineTotal: variant.price * quantity,
    });
  }
  const { pricing, couponMessage } = priceLines(lines, s.cart.couponCode, istDate(now));
  return {
    lines,
    pricing,
    couponCode: pricing.couponCode,
    couponMessage: s.cart.couponCode ? couponMessage : null,
  };
}

function addToCart(s: LocalState, productId: number, variantId: string | undefined, qty: number) {
  const { product, variant } = resolveVariant(s, productId, variantId);
  if (variant.stock <= 0)
    throw fail(409, 'OUT_OF_STOCK', `${product.name} (${variant.label}) is currently unavailable.`);
  const line = s.cart.lines.find((l) => l.productId === productId && l.variantId === variant.id);
  const current = line?.quantity ?? 0;
  const next = Math.min(variant.stock, current + qty);
  if (line) line.quantity = next;
  else s.cart.lines.push({ productId, variantId: variant.id, quantity: next });
  return { product, variant, capped: current + qty > variant.stock };
}

function nextDeliveryFor(
  sub: Pick<Subscription, 'frequency' | 'weekday' | 'skippedDates' | 'status'>,
  today: string,
): string | null {
  if (sub.status !== 'ACTIVE') return null;
  let candidate = addDays(today, 1);
  for (let i = 0; i < 60; i++) {
    const matches =
      sub.frequency === 'DAILY' ||
      (sub.frequency === 'ALTERNATE_DAYS' && i % 2 === 0) ||
      (sub.frequency === 'WEEKLY' && weekdayOf(candidate) === sub.weekday);
    if (matches && !sub.skippedDates.includes(candidate)) return candidate;
    candidate = addDays(candidate, 1);
  }
  return null;
}

function estimate(s: LocalState, items: SubscriptionInput['items']) {
  return items.reduce((sum, i) => {
    const p = findProduct(s.stock, i.productId);
    const v = p?.variants.find((x) => x.id === i.variantId);
    return sum + (v ? v.price * i.quantity : 0);
  }, 0);
}

const ORDER_FLOW: OrderStatus[] = ['CONFIRMED', 'PROCESSING', 'PACKED', 'OUT_FOR_DELIVERY', 'DELIVERED'];

/* ---------------- catalogue ---------------- */

/** Hindi names and transliterations ("tamatar", "टमाटर"). Whole-word containment both ways for spoken input. */
function matchesLocal(p: Product, q: string) {
  if (p.localName && (p.localName.includes(q) || q.includes(p.localName))) return true;
  return Boolean(
    p.searchTerms?.some((t) => {
      const term = t.toLowerCase();
      return term.includes(q) || (term.length >= 3 && q.split(/\s+/).includes(term));
    }),
  );
}

on('GET', '/categories', () => categories);

on('GET', '/products', ({ db, query }) => {
  const q: ProductQuery = {
    q: query.q?.toLowerCase().trim(),
    category: query.category,
    sort: (query.sort as ProductQuery['sort']) ?? 'featured',
    inStock: query.inStock === 'true',
    page: Number(query.page ?? 0),
    size: Number(query.size ?? 24),
  };
  let list = products(db.read()).filter(
    (p) =>
      (!q.category || q.category === 'all' || p.categorySlug === q.category) &&
      (!q.inStock || p.stockStatus !== 'OUT_OF_STOCK') &&
      (!q.q ||
        p.name.toLowerCase().includes(q.q) ||
        p.categoryName.toLowerCase().includes(q.q) ||
        p.description.toLowerCase().includes(q.q) ||
        matchesLocal(p, q.q)),
  );
  const byStock = (p: Product) => (p.stockStatus === 'OUT_OF_STOCK' ? 1 : 0);
  if (q.sort === 'price_asc') list = [...list].sort((a, b) => a.fromPrice - b.fromPrice);
  else if (q.sort === 'price_desc') list = [...list].sort((a, b) => b.fromPrice - a.fromPrice);
  else if (q.sort === 'name') list = [...list].sort((a, b) => a.name.localeCompare(b.name));
  else
    list = [...list].sort(
      (a, b) => byStock(a) - byStock(b) || Number(b.featured) - Number(a.featured) || a.id - b.id,
    );
  return paginate(list, q.page, q.size);
});

on('GET', '/products/featured', ({ db }) => products(db.read()).filter((p) => p.featured));

on('GET', '/products/suggestions', ({ db, query }): SearchSuggestion[] => {
  const q = (query.q ?? '').toLowerCase().trim();
  if (!q) return [];
  return products(db.read())
    .filter(
      (p) =>
        p.name.toLowerCase().includes(q) || p.categoryName.toLowerCase().includes(q) || matchesLocal(p, q),
    )
    .sort((a, b) => Number(b.name.toLowerCase().startsWith(q)) - Number(a.name.toLowerCase().startsWith(q)))
    .slice(0, 6)
    .map((p) => ({
      productId: p.id,
      slug: p.slug,
      name: p.name,
      localName: p.localName,
      categoryName: p.categoryName,
      fromPrice: p.fromPrice,
      image: p.image,
    }));
});

on('GET', '/products/:idOrSlug', ({ db, params }) => {
  const p = findProduct(db.read().stock, params.idOrSlug!);
  if (!p) throw fail(404, 'PRODUCT_NOT_FOUND', 'We could not find that product.');
  return p;
});

on('GET', '/products/:id/recommendations', ({ db, params }) => {
  const s = db.read();
  const p = findProduct(s.stock, params.id!);
  if (!p) return { similar: [], boughtTogether: [] };
  const all = products(s);
  const together = new Map<number, number>();
  for (const group of [
    ...bundleSeeds.map((b) => b.productIds),
    ...recipes.map((r) => r.ingredients.map((i) => i.productId)),
  ]) {
    if (!group.includes(p.id)) continue;
    for (const id of group) if (id !== p.id) together.set(id, (together.get(id) ?? 0) + 1);
  }
  const boughtTogether = [...together.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([id]) => all.find((x) => x.id === id)!)
    .filter((x) => x && x.stockStatus !== 'OUT_OF_STOCK')
    .slice(0, 3);
  const similar = all.filter((x) => x.categorySlug === p.categorySlug && x.id !== p.id).slice(0, 4);
  return { similar, boughtTogether };
});

/* ---------------- content ---------------- */

on('GET', '/bundles', ({ db }): Bundle[] => {
  const s = db.read();
  return bundleSeeds.map((b) => ({
    slug: b.slug,
    name: b.name,
    description: b.description,
    image: b.image,
    price: b.price,
    items: b.productIds.map((id) => {
      const p = findProduct(s.stock, id)!;
      return { productId: id, variantId: p.defaultVariantId, quantity: 1 };
    }),
  }));
});

on('GET', '/recipes', () => recipes);
on('GET', '/recipes/:slug', ({ params }) => {
  const r = recipes.find((x) => x.slug === params.slug);
  if (!r) throw fail(404, 'NOT_FOUND', 'Recipe not found.');
  return r;
});

on('GET', '/farms', () => farms);
on('GET', '/farms/harvest-calendar', () => harvestCalendar);
on('GET', '/farms/:slug', ({ params }) => {
  const f = farms.find((x) => x.slug === params.slug);
  if (!f) throw fail(404, 'NOT_FOUND', 'Farm not found.');
  return f;
});

function batchFor(id: number): Batch | null {
  const p = seedProducts.find((x) => x.id === id);
  if (!p) return null;
  return {
    batchNumber: `FM-DEMO-${String(id).padStart(4, '0')}`,
    productId: p.id,
    productName: p.name,
    productSlug: p.slug,
    image: p.image,
    originLabel: p.origin,
    farmSlug: productFarm[p.id] ?? null,
    harvestDate: null,
    packedDate: null,
    bestBefore: null,
    qualityCheck: null,
    status: 'ILLUSTRATIVE',
    storage: p.storage,
    verified: false,
  };
}

on('GET', '/batches', ({ query }) => {
  const list = seedProducts.slice(0, 9).map((p) => batchFor(p.id)!);
  return query.farm ? list.filter((b) => b.farmSlug === query.farm) : list;
});
on('GET', '/batches/:batchNumber', ({ params }) => {
  const id = Number(params.batchNumber!.replace(/\D/g, ''));
  const b = batchFor(id);
  if (!b) throw fail(404, 'NOT_FOUND', 'Batch not found.');
  return b;
});

/* ---------------- cart ---------------- */

on('GET', '/cart', ({ db, now }) => buildCart(db.read(), now));

on('POST', '/cart/items', (ctx) => {
  const {
    productId,
    variantId,
    quantity = 1,
  } = body<{ productId: number; variantId?: string; quantity?: number }>(ctx);
  const qty = Math.floor(Number(quantity));
  validate({ quantity: [qty >= 1 && qty <= 50, 'Quantity must be between 1 and 50.'] });
  ctx.db.write((s) => addToCart(s, Number(productId), variantId, qty));
  return buildCart(ctx.db.read(), ctx.now);
});

on('POST', '/cart/items/bulk', (ctx) => {
  const { items } = body<{ items: { productId: number; variantId?: string; quantity: number }[] }>(ctx);
  const skipped: string[] = [];
  ctx.db.write((s) => {
    for (const i of items ?? []) {
      try {
        addToCart(s, Number(i.productId), i.variantId, Math.max(1, Math.floor(i.quantity || 1)));
      } catch {
        skipped.push(findProduct(s.stock, i.productId)?.name ?? 'An item');
      }
    }
  });
  return { cart: buildCart(ctx.db.read(), ctx.now), skipped };
});

on('PATCH', '/cart/items/:lineId', (ctx) => {
  const { quantity, variantId } = body<{ quantity?: number; variantId?: string }>(ctx);
  const [pid, vid] = ctx.params.lineId!.split(':');
  ctx.db.write((s) => {
    const line = s.cart.lines.find((l) => l.productId === Number(pid) && l.variantId === vid);
    if (!line) throw fail(404, 'LINE_NOT_FOUND', 'That item is no longer in your basket.');
    if (variantId && variantId !== line.variantId) {
      const { variant } = resolveVariant(s, line.productId, variantId);
      if (variant.stock <= 0) throw fail(409, 'OUT_OF_STOCK', 'That pack size is unavailable.');
      const existing = s.cart.lines.find((l) => l.productId === line.productId && l.variantId === variant.id);
      if (existing) {
        existing.quantity = Math.min(variant.stock, existing.quantity + line.quantity);
        s.cart.lines = s.cart.lines.filter((l) => l !== line);
      } else {
        line.variantId = variant.id;
        line.quantity = Math.min(variant.stock, line.quantity);
      }
      return;
    }
    const q = Math.floor(Number(quantity));
    if (!Number.isFinite(q)) throw fail(422, 'VALIDATION_FAILED', 'Quantity is required.');
    if (q <= 0) s.cart.lines = s.cart.lines.filter((l) => l !== line);
    else {
      const { variant } = resolveVariant(s, line.productId, line.variantId);
      line.quantity = Math.min(variant.stock, q, 50);
    }
  });
  return buildCart(ctx.db.read(), ctx.now);
});

on('DELETE', '/cart/items/:lineId', (ctx) => {
  const [pid, vid] = ctx.params.lineId!.split(':');
  ctx.db.write((s) => {
    s.cart.lines = s.cart.lines.filter((l) => !(l.productId === Number(pid) && l.variantId === vid));
  });
  return buildCart(ctx.db.read(), ctx.now);
});

on('PUT', '/cart/coupon', (ctx) => {
  const { code } = body<{ code: string }>(ctx);
  const normalized = String(code ?? '')
    .trim()
    .toUpperCase();
  validate({ code: [normalized.length > 0, 'Enter a promo code.'] });
  const s = ctx.db.read();
  const priced = priceLines(buildCart(s, ctx.now).lines, normalized, istDate(ctx.now));
  if (!priced.pricing.couponCode)
    throw fail(422, 'COUPON_INVALID', priced.couponMessage ?? 'This code cannot be applied.', {
      code: priced.couponMessage ?? '',
    });
  ctx.db.write((st) => void (st.cart.couponCode = normalized));
  return buildCart(ctx.db.read(), ctx.now);
});

on('DELETE', '/cart/coupon', (ctx) => {
  ctx.db.write((s) => void (s.cart.couponCode = null));
  return buildCart(ctx.db.read(), ctx.now);
});

/* ---------------- wishlist ---------------- */

on('GET', '/wishlist', ({ db }) => db.read().wishlist);
on('PUT', '/wishlist/:productId', ({ db, params }) =>
  db.write((s) => {
    const id = Number(params.productId);
    if (!s.wishlist.includes(id)) s.wishlist.push(id);
    return s.wishlist;
  }),
);
on('DELETE', '/wishlist/:productId', ({ db, params }) =>
  db.write((s) => {
    s.wishlist = s.wishlist.filter((x) => x !== Number(params.productId));
    return s.wishlist;
  }),
);

/* ---------------- delivery ---------------- */

on('GET', '/delivery/serviceability', ({ query }) => checkServiceability(String(query.pin ?? '')));
on('GET', '/delivery/slots', ({ db, query, now }) =>
  listSlots(String(query.pin ?? ''), now, db.read().slotBookings),
);

/* ---------------- auth ---------------- */

function session(user: User): Session {
  return { user, accessToken: null, demo: true };
}

on('POST', '/auth/register', (ctx) => {
  const b = body<{ name: string; email: string; password: string }>(ctx);
  const email = String(b.email ?? '')
    .trim()
    .toLowerCase();
  validate({
    name: [String(b.name ?? '').trim().length >= 2, 'Enter your name.'],
    email: [EMAIL.test(email), 'Enter a valid email address.'],
    password: [String(b.password ?? '').length >= 8, 'Use at least 8 characters.'],
  });
  return ctx.db.write((s) => {
    if (s.users.some((u) => u.email === email))
      throw fail(409, 'EMAIL_TAKEN', 'An account with this email already exists. Sign in instead.', {
        email: 'Already registered.',
      });
    // Demo mode never stores the password. The real backend hashes it (BCrypt/Argon2).
    const user: User = {
      id: uid('u_'),
      name: b.name.trim(),
      email,
      phone: null,
      language: 'English',
      roles: ['CUSTOMER'],
      createdAt: ctx.now.toISOString(),
    };
    s.users.push(user);
    s.perUser[user.id] = newUserData(referralFor(user));
    s.sessionUserId = user.id;
    return session(user);
  });
});

on('POST', '/auth/login', (ctx) => {
  const b = body<{ email: string; password: string }>(ctx);
  const email = String(b.email ?? '')
    .trim()
    .toLowerCase();
  validate({
    email: [EMAIL.test(email), 'Enter a valid email address.'],
    password: [String(b.password ?? '').length > 0, 'Enter your password.'],
  });
  return ctx.db.write((s) => {
    const user = s.users.find((u) => u.email === email);
    if (!user) throw fail(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
    s.sessionUserId = user.id;
    return session(user);
  });
});

on('POST', '/auth/logout', ({ db }) => db.write((s) => void (s.sessionUserId = null)));

on('GET', '/auth/session', ({ db }) => {
  const user = currentUser(db.read());
  return user ? session(user) : null;
});

on('POST', '/auth/password-reset', (ctx) => {
  const { email } = body<{ email: string }>(ctx);
  validate({ email: [EMAIL.test(String(email ?? '')), 'Enter a valid email address.'] });
  // Always the same answer, so the endpoint cannot be used to discover accounts.
  return { message: 'If an account exists for that email, a reset link will be sent.' };
});

/* ---------------- account ---------------- */

on('GET', '/me', (ctx) => requireUser(ctx).user);

on('PATCH', '/me', (ctx) => {
  const b = body<Partial<Pick<User, 'name' | 'phone' | 'language'>>>(ctx);
  validate({
    name: [b.name === undefined || b.name.trim().length >= 2, 'Enter your name.'],
    phone: [!b.phone || PHONE.test(b.phone), 'Enter a 10-digit Indian mobile number.'],
  });
  const { user } = requireUser(ctx);
  return ctx.db.write(() => {
    if (b.name !== undefined) user.name = b.name.trim();
    if (b.phone !== undefined) user.phone = b.phone || null;
    if (b.language) user.language = b.language;
    return user;
  });
});

on('DELETE', '/me', (ctx) => {
  const { user } = requireUser(ctx);
  ctx.db.write((s) => {
    s.users = s.users.filter((u) => u.id !== user.id);
    delete s.perUser[user.id];
    s.sessionUserId = null;
  });
  return undefined;
});

function validateAddress(a: AddressInput) {
  validate({
    name: [String(a.name ?? '').trim().length >= 2, 'Enter the recipient name.'],
    phone: [PHONE.test(String(a.phone ?? '')), 'Enter a 10-digit Indian mobile number.'],
    line1: [String(a.line1 ?? '').trim().length >= 5, 'Enter the full address.'],
    city: [String(a.city ?? '').trim().length >= 2, 'Enter the city.'],
    pin: [PIN.test(String(a.pin ?? '')), 'Enter a valid 6-digit PIN code.'],
  });
}

on('GET', '/me/addresses', (ctx) => requireUser(ctx).data.addresses);
on('POST', '/me/addresses', (ctx) => {
  const a = body<AddressInput>(ctx);
  validateAddress(a);
  const { data } = requireUser(ctx);
  return ctx.db.write(() => {
    const makeDefault = a.isDefault || data.addresses.length === 0;
    if (makeDefault) data.addresses.forEach((x) => (x.isDefault = false));
    const address: Address = { ...a, landmark: a.landmark ?? '', id: uid('a_'), isDefault: makeDefault };
    data.addresses.push(address);
    return address;
  });
});
on('DELETE', '/me/addresses/:id', (ctx) => {
  const { data } = requireUser(ctx);
  ctx.db.write(() => {
    const removed = data.addresses.find((a) => a.id === ctx.params.id);
    data.addresses = data.addresses.filter((a) => a.id !== ctx.params.id);
    if (removed?.isDefault && data.addresses[0]) data.addresses[0].isDefault = true;
  });
  return data.addresses;
});
on('POST', '/me/addresses/:id/default', (ctx) => {
  const { data } = requireUser(ctx);
  ctx.db.write(() => data.addresses.forEach((a) => (a.isDefault = a.id === ctx.params.id)));
  return data.addresses;
});

on('GET', '/me/notification-preferences', (ctx) => requireUser(ctx).data.notifications);
on('PUT', '/me/notification-preferences', (ctx) => {
  const b = body<UserData['notifications']>(ctx);
  const { data } = requireUser(ctx);
  return ctx.db.write(
    () =>
      (data.notifications = {
        orderUpdates: !!b.orderUpdates,
        offers: !!b.offers,
        harvestNotes: !!b.harvestNotes,
      }),
  );
});

on('GET', '/me/wallet', (ctx) => requireUser(ctx).data.wallet);
on('POST', '/me/wallet/redeem', (ctx) => {
  const { data } = requireUser(ctx);
  return ctx.db.write(() => {
    const w = data.wallet;
    if (w.points < 100) throw fail(409, 'INSUFFICIENT_POINTS', 'You need at least 100 points to redeem.');
    w.points -= 100;
    w.credit += 10;
    w.transactions.unshift({
      id: uid('w_'),
      createdAt: ctx.now.toISOString(),
      type: 'REDEEM',
      points: -100,
      credit: 10,
      description: 'Redeemed 100 points for ₹10 credit (demo)',
    });
    return w;
  });
});

on('GET', '/me/lists', (ctx) => requireUser(ctx).data.lists);
on('POST', '/me/lists', (ctx) => {
  const { name, fromCart } = body<{ name: string; fromCart?: boolean }>(ctx);
  validate({
    name: [
      String(name ?? '').trim().length >= 1 && String(name).length <= 60,
      'Give your list a name (up to 60 characters).',
    ],
  });
  const { data } = requireUser(ctx);
  const s = ctx.db.read();
  const items = fromCart ? s.cart.lines.map((l) => ({ ...l })) : [];
  if (fromCart && !items.length) throw fail(409, 'CART_EMPTY', 'Add products to your basket first.');
  return ctx.db.write(() => {
    const list: ShoppingList = { id: uid('l_'), name: name.trim(), createdAt: ctx.now.toISOString(), items };
    data.lists.unshift(list);
    return list;
  });
});
on('DELETE', '/me/lists/:id', (ctx) => {
  const { data } = requireUser(ctx);
  ctx.db.write(() => (data.lists = data.lists.filter((l) => l.id !== ctx.params.id)));
  return data.lists;
});

/* ---------------- checkout & orders ---------------- */

on('GET', '/checkout/config', (): CheckoutConfig => ({
  codEnabled: true,
  onlinePaymentsEnabled: false,
  demo: true,
}));

on('POST', '/orders', (ctx) => {
  const input = body<PlaceOrderInput>(ctx);
  const { data } = requireUser(ctx);
  if (!ctx.idempotencyKey) throw fail(400, 'IDEMPOTENCY_KEY_REQUIRED', 'Missing Idempotency-Key header.');
  const s = ctx.db.read();
  const existingId = s.idempotency[ctx.idempotencyKey];
  if (existingId) {
    const existing = data.orders.find((o) => o.id === existingId);
    if (existing) return existing;
  }

  const address = input.addressId ? data.addresses.find((a) => a.id === input.addressId) : input.address;
  if (!address) throw fail(422, 'VALIDATION_FAILED', 'Choose a delivery address.', { address: 'Required.' });
  validateAddress(address);
  const area = checkServiceability(address.pin);
  if (!area.serviceable) throw fail(422, 'PIN_NOT_SERVICEABLE', area.message, { pin: area.message });

  if (input.paymentMethod !== 'COD')
    throw fail(
      422,
      'PAYMENT_METHOD_UNAVAILABLE',
      'Online payments are not enabled yet. Choose cash on delivery.',
    );

  const cart = buildCart(s, ctx.now);
  if (!cart.lines.length) throw fail(409, 'CART_EMPTY', 'Your basket is empty.');
  // Detect lines that were capped by stock since the shopper last looked.
  for (const l of s.cart.lines) {
    const p = findProduct(s.stock, l.productId);
    const v = p?.variants.find((x) => x.id === l.variantId);
    if (!p || !v || v.stock < l.quantity) {
      throw fail(
        409,
        'INSUFFICIENT_STOCK',
        `Only ${Math.max(0, v?.stock ?? 0)} of ${p?.name ?? 'an item'}${v ? ` (${v.label})` : ''} left. Please update your basket.`,
      );
    }
  }
  if (cart.pricing.subtotal < area.minimumOrder) {
    throw fail(422, 'BELOW_MINIMUM_ORDER', `The minimum order for your area is ₹${area.minimumOrder}.`);
  }

  const slot = listSlots(address.pin, ctx.now, s.slotBookings).find((x) => x.id === input.slotId);
  if (!slot) throw fail(422, 'SLOT_INVALID', 'Choose a delivery slot.', { slot: 'Required.' });
  if (!slot.available)
    throw fail(409, 'SLOT_FULL', 'That delivery slot just filled up. Please choose another.', {
      slot: 'Full.',
    });

  return ctx.db.write((st) => {
    // Reserve stock and slot capacity in the same synchronous write.
    for (const l of cart.lines) {
      const seed = seedProducts.find((p) => p.id === l.productId)!;
      st.stock[l.variantId] = (st.stock[l.variantId] ?? seed.stock) - l.quantity;
    }
    st.slotBookings[slot.id] = (st.slotBookings[slot.id] ?? 0) + 1;

    const at = ctx.now.toISOString();
    const orderNumber = `FM${istDate(ctx.now).replace(/-/g, '').slice(2)}-${String(Math.floor(Math.random() * 9000) + 1000)}`;
    const order: Order = {
      id: uid('o_'),
      orderNumber,
      createdAt: at,
      status: 'CONFIRMED',
      items: cart.lines.map((l) => {
        const v = findProduct(st.stock, l.productId)!.variants.find((x) => x.id === l.variantId)!;
        return {
          productId: l.productId,
          productSlug: l.productSlug,
          variantId: l.variantId,
          sku: v.sku,
          name: l.name,
          variantLabel: l.variantLabel,
          image: l.image,
          unitPrice: l.unitPrice,
          quantity: l.quantity,
          lineTotal: l.lineTotal,
        };
      }),
      pricing: cart.pricing,
      address: {
        label: address.label,
        name: address.name,
        phone: address.phone,
        line1: address.line1,
        landmark: address.landmark ?? '',
        city: address.city,
        pin: address.pin,
      },
      slot: { id: slot.id, date: slot.date, label: slot.label },
      paymentMethod: 'COD',
      paymentStatus: 'PENDING',
      note: input.note?.slice(0, 200) ?? '',
      statusHistory: [
        { status: 'CREATED', at },
        { status: 'CONFIRMED', at, note: 'Cash on delivery (demo order — nothing will be delivered).' },
      ],
      demo: true,
    };
    data.orders.unshift(order);
    st.idempotency[ctx.idempotencyKey!] = order.id;
    const points = Math.floor(order.pricing.total / 10);
    data.wallet.points += points;
    data.wallet.transactions.unshift({
      id: uid('w_'),
      createdAt: at,
      type: 'EARN',
      points,
      credit: 0,
      description: `Points for order ${orderNumber} (demo)`,
    });
    if (input.address && !data.addresses.some((a) => a.line1 === address.line1 && a.pin === address.pin)) {
      data.addresses.forEach((a) => (a.isDefault = false));
      data.addresses.push({ ...address, landmark: address.landmark ?? '', id: uid('a_'), isDefault: true });
    }
    st.cart = { lines: [], couponCode: null };
    return order;
  });
});

on('GET', '/orders', (ctx) => {
  const { data } = requireUser(ctx);
  return paginate(data.orders, Number(ctx.query.page ?? 0), Number(ctx.query.size ?? 20));
});

on('GET', '/orders/:id', (ctx) => {
  const { data } = requireUser(ctx);
  const order = data.orders.find((o) => o.id === ctx.params.id || o.orderNumber === ctx.params.id);
  if (!order) throw fail(404, 'ORDER_NOT_FOUND', 'We could not find that order.');
  return order;
});

on('POST', '/orders/:id/cancel', (ctx) => {
  const { data } = requireUser(ctx);
  return ctx.db.write((st) => {
    const order = data.orders.find((o) => o.id === ctx.params.id);
    if (!order) throw fail(404, 'ORDER_NOT_FOUND', 'We could not find that order.');
    if (!['CONFIRMED', 'PROCESSING', 'PAYMENT_PENDING', 'CREATED'].includes(order.status)) {
      throw fail(
        409,
        'ORDER_NOT_CANCELLABLE',
        'This order can no longer be cancelled. Please contact support.',
      );
    }
    for (const i of order.items) {
      const seed = seedProducts.find((p) => p.id === i.productId);
      if (seed) st.stock[i.variantId] = (st.stock[i.variantId] ?? seed.stock) + i.quantity;
    }
    st.slotBookings[order.slot.id] = Math.max(0, (st.slotBookings[order.slot.id] ?? 1) - 1);
    order.status = 'CANCELLED';
    order.paymentStatus = 'NOT_REQUIRED';
    order.statusHistory.push({ status: 'CANCELLED', at: ctx.now.toISOString(), note: 'Cancelled by you.' });
    return order;
  });
});

/** Demo-only: moves an order one step along the fulfilment flow so tracking can be previewed. */
on('POST', '/demo/orders/:id/advance', (ctx) => {
  const { data } = requireUser(ctx);
  return ctx.db.write(() => {
    const order = data.orders.find((o) => o.id === ctx.params.id);
    if (!order) throw fail(404, 'ORDER_NOT_FOUND', 'We could not find that order.');
    const i = ORDER_FLOW.indexOf(order.status);
    if (i < 0 || i === ORDER_FLOW.length - 1) return order;
    order.status = ORDER_FLOW[i + 1]!;
    if (order.status === 'DELIVERED') order.paymentStatus = 'PAID';
    order.statusHistory.push({
      status: order.status,
      at: ctx.now.toISOString(),
      note: 'Simulated in demo mode.',
    });
    return order;
  });
});

/* ---------------- subscriptions ---------------- */

function validateSubscription(input: SubscriptionInput) {
  validate({
    name: [String(input.name ?? '').trim().length >= 1, 'Name your basket.'],
    items: [
      Array.isArray(input.items) && input.items.some((i) => i.quantity > 0),
      'Add at least one product.',
    ],
    frequency: [['DAILY', 'ALTERNATE_DAYS', 'WEEKLY'].includes(input.frequency), 'Choose a frequency.'],
    weekday: [Number.isInteger(input.weekday) && input.weekday >= 0 && input.weekday <= 6, 'Choose a day.'],
  });
}

on('GET', '/subscriptions', (ctx) => {
  const { data } = requireUser(ctx);
  const today = istDate(ctx.now);
  return data.subscriptions.map((s) => ({ ...s, nextDelivery: nextDeliveryFor(s, today) }));
});

on('POST', '/subscriptions', (ctx) => {
  const input = body<SubscriptionInput>(ctx);
  validateSubscription(input);
  const { data } = requireUser(ctx);
  return ctx.db.write((st) => {
    const at = ctx.now.toISOString();
    const items = input.items.filter((i) => i.quantity > 0);
    const sub: Subscription = {
      id: uid('s_'),
      ...input,
      name: input.name.trim(),
      items,
      status: 'ACTIVE',
      estimatedTotal: estimate(st, items),
      nextDelivery: null,
      skippedDates: [],
      createdAt: at,
      history: [{ at, event: 'Basket created' }],
    };
    sub.nextDelivery = nextDeliveryFor(sub, istDate(ctx.now));
    data.subscriptions.unshift(sub);
    return sub;
  });
});

function withSub(ctx: Ctx, fn: (sub: Subscription, st: LocalState) => void) {
  const { data } = requireUser(ctx);
  return ctx.db.write((st) => {
    const sub = data.subscriptions.find((s) => s.id === ctx.params.id);
    if (!sub) throw fail(404, 'NOT_FOUND', 'Subscription not found.');
    if (sub.status === 'CANCELLED') throw fail(409, 'SUBSCRIPTION_CANCELLED', 'This basket was cancelled.');
    fn(sub, st);
    sub.nextDelivery = nextDeliveryFor(sub, istDate(ctx.now));
    return sub;
  });
}

on('PUT', '/subscriptions/:id', (ctx) => {
  const input = body<SubscriptionInput>(ctx);
  validateSubscription(input);
  return withSub(ctx, (sub, st) => {
    Object.assign(sub, input, { name: input.name.trim(), items: input.items.filter((i) => i.quantity > 0) });
    sub.estimatedTotal = estimate(st, sub.items);
    sub.history.unshift({ at: ctx.now.toISOString(), event: 'Basket updated' });
  });
});
on('POST', '/subscriptions/:id/pause', (ctx) =>
  withSub(ctx, (sub) => {
    sub.status = 'PAUSED';
    sub.history.unshift({ at: ctx.now.toISOString(), event: 'Paused' });
  }),
);
on('POST', '/subscriptions/:id/resume', (ctx) =>
  withSub(ctx, (sub) => {
    sub.status = 'ACTIVE';
    sub.history.unshift({ at: ctx.now.toISOString(), event: 'Resumed' });
  }),
);
on('POST', '/subscriptions/:id/skip-next', (ctx) =>
  withSub(ctx, (sub) => {
    const next = nextDeliveryFor(sub, istDate(ctx.now));
    if (!next) throw fail(409, 'NOTHING_TO_SKIP', 'There is no upcoming delivery to skip.');
    sub.skippedDates.push(next);
    sub.history.unshift({ at: ctx.now.toISOString(), event: `Skipped delivery on ${next}` });
  }),
);
on('POST', '/subscriptions/:id/cancel', (ctx) => {
  const { data } = requireUser(ctx);
  return ctx.db.write(() => {
    const sub = data.subscriptions.find((s) => s.id === ctx.params.id);
    if (!sub) throw fail(404, 'NOT_FOUND', 'Subscription not found.');
    sub.status = 'CANCELLED';
    sub.nextDelivery = null;
    sub.history.unshift({ at: ctx.now.toISOString(), event: 'Cancelled' });
    return sub;
  });
});

/* ---------------- reviews, support, newsletter ---------------- */

on('GET', '/products/:id/reviews', ({ db, params }) => {
  const id = Number(params.id);
  const all = db.read().reviews.filter((r) => r.productId === id);
  return {
    published: all.filter((r) => r.status === 'PUBLISHED'),
    mine: all.filter((r) => r.status === 'PENDING'),
  };
});

on('POST', '/products/:id/reviews', (ctx) => {
  const b = body<{ authorName: string; rating: number; text: string }>(ctx);
  validate({
    authorName: [String(b.authorName ?? '').trim().length >= 2, 'Enter your name.'],
    rating: [Number.isInteger(b.rating) && b.rating >= 1 && b.rating <= 5, 'Choose a rating.'],
    text: [String(b.text ?? '').trim().length >= 10, 'Write at least 10 characters.'],
  });
  return ctx.db.write((s) => {
    const review: Review = {
      id: uid('r_'),
      productId: Number(ctx.params.id),
      authorName: b.authorName.trim(),
      rating: b.rating,
      text: b.text.trim().slice(0, 1000),
      status: 'PENDING',
      createdAt: ctx.now.toISOString(),
    };
    s.reviews.push(review);
    return review;
  });
});

on('GET', '/support/tickets', (ctx) => requireUser(ctx).data.tickets);
on('POST', '/support/tickets', (ctx) => {
  const b = body<{ topic: string; message: string; orderNumber?: string }>(ctx);
  validate({
    topic: [String(b.topic ?? '').length > 0, 'Choose a topic.'],
    message: [String(b.message ?? '').trim().length >= 10, 'Tell us a little more (at least 10 characters).'],
  });
  const { data } = requireUser(ctx);
  return ctx.db.write(() => {
    const t: SupportTicket = {
      id: uid('t_'),
      reference: `SR-${Date.now().toString().slice(-6)}`,
      topic: b.topic,
      message: b.message.trim().slice(0, 2000),
      orderNumber: b.orderNumber?.trim() || null,
      status: 'OPEN',
      createdAt: ctx.now.toISOString(),
    };
    data.tickets.unshift(t);
    return t;
  });
});

on('POST', '/newsletter/subscriptions', (ctx) => {
  const { email, consent } = body<{ email: string; consent: boolean }>(ctx);
  const normalized = String(email ?? '')
    .trim()
    .toLowerCase();
  validate({
    email: [EMAIL.test(normalized), 'Enter a valid email address.'],
    consent: [consent === true, 'Please confirm you would like to receive emails.'],
  });
  ctx.db.write((s) => {
    if (!s.newsletter.some((n) => n.email === normalized))
      s.newsletter.push({ email: normalized, consentAt: ctx.now.toISOString() });
  });
  return { message: 'You are on the list.' };
});
