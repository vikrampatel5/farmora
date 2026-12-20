import { describe, expect, it } from 'vitest';
import type { Cart } from '@/api/types';
import { basketMessage, whatsappUrl } from './whatsapp';

const cart = {
  lines: [
    { productId: 1, name: 'Desi Tomatoes', variantLabel: '1 kg', quantity: 2, lineTotal: 120 },
    { productId: 4, name: 'Tender Spinach', variantLabel: '1 bunch', quantity: 1, lineTotal: 25 },
  ],
  pricing: { total: 179 },
} as unknown as Cart;

describe('WhatsApp basket', () => {
  it('lists each item with its Hindi name, the total and the PIN', () => {
    const text = basketMessage(cart, { pin: '482002', localNames: { 1: 'टमाटर' } });
    expect(text).toContain('• Desi Tomatoes (टमाटर), 1 kg × 2 = ₹120');
    expect(text).toContain('• Tender Spinach, 1 bunch × 1 = ₹25');
    expect(text).toContain('Estimated total: ₹179');
    expect(text).toContain('Delivery PIN: 482002');
  });

  it('asks for a PIN when none is set', () => {
    expect(basketMessage(cart, {})).toContain('Delivery PIN: (please add)');
  });

  it('opens a chat picker when no business number is configured', () => {
    expect(whatsappUrl('Hi there')).toBe('https://wa.me/?text=Hi%20there');
  });
});
