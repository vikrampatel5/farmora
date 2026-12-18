import { couponRules, pricingRules } from '@/data/seed';
import type { Pricing } from '../types';

export interface PricedLine {
  unitPrice: number;
  unitMrp: number;
  quantity: number;
}

export interface CouponResult {
  discount: number;
  valid: boolean;
  message: string | null;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Validates a coupon against a subtotal on a date (YYYY-MM-DD). Pure, so it is easy to test. */
export function evaluateCoupon(code: string | null, subtotal: number, today: string): CouponResult {
  if (!code) return { discount: 0, valid: false, message: null };
  const rule = couponRules.find((c) => c.code === code.trim().toUpperCase());
  if (!rule) return { discount: 0, valid: false, message: 'This code is not valid.' };
  if (today > rule.validUntil) return { discount: 0, valid: false, message: `${rule.code} has expired.` };
  if (subtotal < rule.minSubtotal) {
    return {
      discount: 0,
      valid: false,
      message: `Add ₹${round2(rule.minSubtotal - subtotal)} more to use ${rule.code} (minimum ₹${rule.minSubtotal}).`,
    };
  }
  let discount = rule.type === 'PERCENT' ? Math.round((subtotal * rule.value) / 100) : rule.value;
  if (rule.maxDiscount !== null) discount = Math.min(discount, rule.maxDiscount);
  discount = Math.min(discount, subtotal);
  return { discount, valid: true, message: `${rule.code} applied: ${rule.description}.` };
}

/** Server-side style recalculation of every money value from catalogue prices. */
export function priceLines(
  lines: PricedLine[],
  couponCode: string | null,
  today: string,
): { pricing: Pricing; couponMessage: string | null } {
  const itemCount = lines.reduce((s, l) => s + l.quantity, 0);
  const subtotal = round2(lines.reduce((s, l) => s + l.unitPrice * l.quantity, 0));
  const mrpTotal = round2(lines.reduce((s, l) => s + Math.max(l.unitMrp, l.unitPrice) * l.quantity, 0));
  const coupon = evaluateCoupon(couponCode, subtotal, today);
  const { freeDeliveryThreshold, deliveryFee: fee, handlingFee: handling } = pricingRules;
  const deliveryFee = subtotal === 0 || subtotal >= freeDeliveryThreshold ? 0 : fee;
  const handlingFee = subtotal === 0 ? 0 : handling;
  const total = round2(Math.max(0, subtotal - coupon.discount + deliveryFee + handlingFee));
  return {
    pricing: {
      itemCount,
      subtotal,
      mrpTotal,
      discount: coupon.discount,
      deliveryFee,
      handlingFee,
      total,
      freeDeliveryThreshold,
      amountToFreeDelivery:
        subtotal === 0 ? freeDeliveryThreshold : Math.max(0, round2(freeDeliveryThreshold - subtotal)),
      couponCode: coupon.valid ? couponCode!.trim().toUpperCase() : null,
    },
    couponMessage: coupon.message,
  };
}
