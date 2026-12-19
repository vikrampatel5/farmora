import { beforeEach, describe, expect, it } from 'vitest';
import { freshTransport } from '@/test/utils';
import {
  accountApi,
  authApi,
  cartApi,
  catalogApi,
  deliveryApi,
  ordersApi,
  subscriptionsApi,
  wishlistApi,
} from '../endpoints';
import { ApiError } from '../errors';
import type { ApiRequest } from '../transport';

let transport: ReturnType<typeof freshTransport>;

async function signUp() {
  return authApi.register('Asha Patil', 'asha@example.com', 'freshveg123');
}
const address = {
  label: 'Home' as const,
  name: 'Asha Patil',
  phone: '9876543210',
  line1: '12 Lane, Napier Town',
  landmark: '',
  city: 'Jabalpur',
  pin: '482002',
};

async function rejects(p: Promise<unknown>): Promise<ApiError> {
  try {
    await p;
  } catch (e) {
    expect(e).toBeInstanceOf(ApiError);
    return e as ApiError;
  }
  throw new Error('expected the call to fail');
}

beforeEach(() => {
  transport = freshTransport();
});

describe('catalogue API', () => {
  it('filters, searches and sorts with pagination metadata', async () => {
    const fruits = await catalogApi.products({ category: 'fruits', sort: 'price_asc' });
    expect(fruits.items.every((p) => p.categorySlug === 'fruits')).toBe(true);
    const prices = fruits.items.map((p) => p.fromPrice);
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
    const search = await catalogApi.products({ q: 'tom' });
    expect(search.items.map((p) => p.slug)).toEqual(['desi-tomatoes']);
    const page = await catalogApi.products({ size: 5, page: 1 });
    expect(page).toMatchObject({ page: 1, size: 5, totalItems: 14, totalPages: 3 });
  });

  it('hides sold-out produce when inStock is set', async () => {
    const all = await catalogApi.products({ size: 50 });
    const inStock = await catalogApi.products({ size: 50, inStock: true });
    expect(all.items.some((p) => p.slug === 'pomegranate')).toBe(true);
    expect(inStock.items.some((p) => p.slug === 'pomegranate')).toBe(false);
  });

  it('gives every variant a unique SKU', async () => {
    const all = await catalogApi.products({ size: 50 });
    const skus = all.items.flatMap((p) => p.variants.map((v) => v.sku));
    expect(new Set(skus).size).toBe(skus.length);
  });

  it('returns 404 for unknown products', async () => {
    expect((await rejects(catalogApi.product('not-a-product'))).status).toBe(404);
  });
});

describe('cart API', () => {
  it('prices lines from the catalogue, not from the client', async () => {
    // A tampered request that tries to send its own price is ignored.
    const cart = await transport.request<Awaited<ReturnType<typeof cartApi.get>>>({
      method: 'POST',
      path: '/cart/items',
      body: { productId: 1, variantId: '1-1kg', quantity: 2, unitPrice: 1, total: 1 },
    } satisfies ApiRequest);
    expect(cart.lines[0]).toMatchObject({ unitPrice: 60, lineTotal: 120 });
    expect(cart.pricing.subtotal).toBe(120);
  });

  it('caps quantity at available stock and refuses sold-out items', async () => {
    const cart = await cartApi.add(13, '13-100g', 50); // stock 14
    expect(cart.lines[0]!.quantity).toBe(14);
    const err = await rejects(cartApi.add(14));
    expect(err).toMatchObject({ status: 409, code: 'OUT_OF_STOCK' });
  });

  it('updates, changes variant, merges duplicates and removes lines', async () => {
    await cartApi.add(1, '1-500g', 1);
    await cartApi.add(1, '1-1kg', 1);
    let cart = await cartApi.update('1:1-500g', { variantId: '1-1kg' });
    expect(cart.lines).toHaveLength(1);
    expect(cart.lines[0]).toMatchObject({ variantId: '1-1kg', quantity: 2 });
    cart = await cartApi.update('1:1-1kg', { quantity: 0 });
    expect(cart.lines).toHaveLength(0);
  });

  it('validates coupons server-side', async () => {
    await cartApi.add(1, '1-1kg', 2); // ₹120
    const err = await rejects(cartApi.applyCoupon('FARM10'));
    expect(err.code).toBe('COUPON_INVALID');
    await cartApi.add(8, '8-1kg', 1); // +₹245 = ₹365
    const cart = await cartApi.applyCoupon('farm10');
    expect(cart.pricing).toMatchObject({ couponCode: 'FARM10', discount: 37 });
  });

  it('drops a coupon that no longer qualifies when the basket shrinks', async () => {
    await cartApi.add(8, '8-1kg', 2); // ₹490
    await cartApi.applyCoupon('FRESH50');
    const cart = await cartApi.update('8:8-1kg', { quantity: 1 });
    expect(cart.pricing.discount).toBe(0);
    expect(cart.pricing.couponCode).toBeNull();
  });
});

describe('wishlist API', () => {
  it('adds and removes saved products idempotently', async () => {
    await wishlistApi.add(3);
    expect(await wishlistApi.add(3)).toEqual([3]);
    expect(await wishlistApi.remove(3)).toEqual([]);
  });
});

describe('auth & authorization', () => {
  it('rejects account data without a session', async () => {
    expect((await rejects(accountApi.addresses())).status).toBe(401);
    expect((await rejects(ordersApi.list())).status).toBe(401);
  });

  it('validates registration and blocks duplicate emails', async () => {
    const err = await rejects(authApi.register('A', 'bad', 'short'));
    expect(Object.keys(err.fieldErrors).sort()).toEqual(['email', 'name', 'password']);
    await signUp();
    await authApi.logout();
    expect((await rejects(signUp())).code).toBe('EMAIL_TAKEN');
  });

  it('never stores the password in the demo database', async () => {
    await signUp();
    expect(JSON.stringify(transport.db.read())).not.toContain('freshveg123');
  });

  it('does not reveal whether an email is registered on password reset', async () => {
    const a = await authApi.requestPasswordReset('nobody@example.com');
    await signUp();
    const b = await authApi.requestPasswordReset('asha@example.com');
    expect(a).toEqual(b);
  });
});

describe('checkout', () => {
  async function ready(pin = '482002') {
    await signUp();
    await cartApi.add(1, '1-1kg', 2);
    await cartApi.add(9, '9-1kg', 1);
    const saved = await accountApi.addAddress({ ...address, pin });
    const slots = await deliveryApi.slots(pin);
    return { addressId: saved.id, slot: slots.find((s) => s.available)! };
  }

  it('creates an order with price, address and slot snapshots and reserves stock', async () => {
    const { addressId, slot } = await ready();
    const order = await ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'key-1');
    expect(order.status).toBe('CONFIRMED');
    expect(order.pricing).toMatchObject({ subtotal: 205, deliveryFee: 29, handlingFee: 5, total: 239 });
    expect(order.address.pin).toBe('482002');
    expect(order.slot.id).toBe(slot.id);
    expect(order.items.map((i) => i.sku)).toEqual(['FRM-001-1KG', 'FRM-009-1KG']);
    expect((await catalogApi.product(1)).variants.find((v) => v.id === '1-1kg')!.stock).toBe(38);
    expect((await cartApi.get()).lines).toHaveLength(0);
    const after = (await deliveryApi.slots('482002')).find((s) => s.id === slot.id)!;
    expect(after.remaining).toBe(slot.remaining - 1);
  });

  it('is idempotent: a duplicate submission returns the same order', async () => {
    const { addressId, slot } = await ready();
    const a = await ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'same-key');
    const b = await ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'same-key');
    expect(b.id).toBe(a.id);
    expect((await ordersApi.list()).totalItems).toBe(1);
  });

  it('refuses a full slot', async () => {
    const { addressId, slot } = await ready();
    transport.db.write((s) => void (s.slotBookings[slot.id] = 12));
    expect(
      (await rejects(ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'k'))).code,
    ).toBe('SLOT_FULL');
  });

  it('refuses when stock ran out after the item was added', async () => {
    const { addressId, slot } = await ready();
    transport.db.write((s) => void (s.stock['1-1kg'] = 1));
    expect(
      (await rejects(ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'k'))).code,
    ).toBe('INSUFFICIENT_STOCK');
  });

  it('refuses an unserviceable PIN and online payment while it is disabled', async () => {
    const { slot } = await ready();
    const far = await accountApi.addAddress({ ...address, pin: '560001' });
    expect(
      (await rejects(ordersApi.place({ addressId: far.id, slotId: slot.id, paymentMethod: 'COD' }, 'k1')))
        .code,
    ).toBe('PIN_NOT_SERVICEABLE');
    const list = await accountApi.addresses();
    expect(
      (
        await rejects(
          ordersApi.place({ addressId: list[0]!.id, slotId: slot.id, paymentMethod: 'ONLINE' }, 'k2'),
        )
      ).code,
    ).toBe('PAYMENT_METHOD_UNAVAILABLE');
  });

  it('requires an idempotency key', async () => {
    const { addressId, slot } = await ready();
    expect(
      (await rejects(ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, ''))).code,
    ).toBe('IDEMPOTENCY_KEY_REQUIRED');
  });

  it('cancelling releases stock and slot; delivered orders cannot be cancelled', async () => {
    const { addressId, slot } = await ready();
    const order = await ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'k');
    const cancelled = await ordersApi.cancel(order.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await catalogApi.product(1)).variants.find((v) => v.id === '1-1kg')!.stock).toBe(40);

    await cartApi.add(2, '2-1kg', 1);
    await cartApi.add(9, '9-1kg', 2);
    const second = await ordersApi.place({ addressId, slotId: slot.id, paymentMethod: 'COD' }, 'k2');
    let o = second;
    for (let i = 0; i < 4; i++) o = await ordersApi.demoAdvance(o.id);
    expect(o.status).toBe('DELIVERED');
    expect(o.statusHistory.map((h) => h.status)).toEqual([
      'CREATED',
      'CONFIRMED',
      'PROCESSING',
      'PACKED',
      'OUT_FOR_DELIVERY',
      'DELIVERED',
    ]);
    expect((await rejects(ordersApi.cancel(o.id))).code).toBe('ORDER_NOT_CANCELLABLE');
  });

  it('enforces the zone minimum order', async () => {
    await signUp();
    await cartApi.add(10, '10-1bunch', 1); // ₹15, outskirts minimum ₹199
    const a = await accountApi.addAddress({ ...address, pin: '483220' });
    const slot = (await deliveryApi.slots('483220')).find((s) => s.available)!;
    expect(
      (await rejects(ordersApi.place({ addressId: a.id, slotId: slot.id, paymentMethod: 'COD' }, 'k'))).code,
    ).toBe('BELOW_MINIMUM_ORDER');
  });
});

describe('subscriptions', () => {
  it('creates, skips, pauses, resumes and cancels a Daily Basket', async () => {
    await signUp();
    const sub = await subscriptionsApi.create({
      name: 'Weekly greens',
      frequency: 'WEEKLY',
      weekday: 6,
      slotLabel: '7 AM – 10 AM',
      householdSize: 2,
      addressId: null,
      items: [{ productId: 4, variantId: '4-1bunch', quantity: 2 }],
    });
    expect(sub).toMatchObject({ status: 'ACTIVE', estimatedTotal: 50, nextDelivery: '2026-12-19' });
    const skipped = await subscriptionsApi.skipNext(sub.id);
    expect(skipped.nextDelivery).toBe('2026-12-26');
    expect((await subscriptionsApi.pause(sub.id)).nextDelivery).toBeNull();
    expect((await subscriptionsApi.resume(sub.id)).status).toBe('ACTIVE');
    const cancelled = await subscriptionsApi.cancel(sub.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await rejects(subscriptionsApi.resume(sub.id))).code).toBe('SUBSCRIPTION_CANCELLED');
  });

  it('requires at least one product', async () => {
    await signUp();
    const err = await rejects(
      subscriptionsApi.create({
        name: 'Empty',
        frequency: 'DAILY',
        weekday: 0,
        slotLabel: 'x',
        householdSize: 1,
        addressId: null,
        items: [],
      }),
    );
    expect(err.fieldErrors.items).toBeDefined();
  });
});

describe('wallet', () => {
  it('earns points on orders and keeps an auditable ledger', async () => {
    await signUp();
    const before = await accountApi.wallet();
    expect(before.points).toBe(120);
    const redeemed = await accountApi.redeemPoints();
    expect(redeemed).toMatchObject({ points: 20, credit: 10 });
    expect(redeemed.transactions[0]).toMatchObject({ type: 'REDEEM', points: -100, credit: 10 });
    expect((await rejects(accountApi.redeemPoints())).code).toBe('INSUFFICIENT_POINTS');
  });
});
