import { describe, expect, it } from 'vitest';
import { evaluateCoupon, priceLines } from './pricing';

const line = (unitPrice: number, quantity: number, unitMrp = unitPrice) => ({ unitPrice, unitMrp, quantity });
const TODAY = '2026-12-18';

describe('pricing', () => {
  it('charges delivery below the free threshold and handling on every non-empty basket', () => {
    const { pricing } = priceLines([line(100, 2)], null, TODAY);
    expect(pricing).toMatchObject({
      subtotal: 200,
      deliveryFee: 29,
      handlingFee: 5,
      total: 234,
      amountToFreeDelivery: 299,
      itemCount: 2,
    });
  });

  it('makes delivery free at exactly the threshold', () => {
    const { pricing } = priceLines([line(499, 1)], null, TODAY);
    expect(pricing.deliveryFee).toBe(0);
    expect(pricing.total).toBe(504);
  });

  it('charges nothing for an empty basket', () => {
    const { pricing } = priceLines([], null, TODAY);
    expect(pricing).toMatchObject({ subtotal: 0, deliveryFee: 0, handlingFee: 0, total: 0 });
  });

  it('applies FARM10 as 10% capped at ₹100', () => {
    expect(evaluateCoupon('FARM10', 300, TODAY).discount).toBe(30);
    expect(evaluateCoupon('farm10', 2000, TODAY).discount).toBe(100);
  });

  it('rejects a coupon below its minimum with a helpful message', () => {
    const r = evaluateCoupon('FRESH50', 350, TODAY);
    expect(r.valid).toBe(false);
    expect(r.message).toMatch(/Add ₹49 more/);
  });

  it('rejects unknown and expired coupons', () => {
    expect(evaluateCoupon('FREEFOOD', 1000, TODAY).valid).toBe(false);
    const expired = evaluateCoupon('FARM10', 1000, '2028-01-01');
    expect(expired.valid).toBe(false);
    expect(expired.message).toMatch(/expired/);
  });

  it('subtracts the discount from the total and reports the coupon code', () => {
    const { pricing } = priceLines([line(200, 2)], 'FRESH50', TODAY);
    expect(pricing).toMatchObject({
      subtotal: 400,
      discount: 50,
      deliveryFee: 29,
      total: 384,
      couponCode: 'FRESH50',
    });
  });

  it('never returns a negative total', () => {
    const { pricing } = priceLines([line(1, 1)], null, TODAY);
    expect(pricing.total).toBeGreaterThanOrEqual(0);
  });
});
