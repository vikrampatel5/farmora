import type { Cart } from '@/api/types';
import { money } from './format';

/** Digits only, with country code (e.g. 9198XXXXXXXX). Unset = the person picks a chat. */
const businessNumber = (import.meta.env.VITE_WHATSAPP_NUMBER ?? '').replace(/\D/g, '');

export const hasWhatsAppNumber = businessNumber.length >= 10;

export function whatsappUrl(text: string) {
  const to = hasWhatsAppNumber ? businessNumber : '';
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

/** A plain-text order list a person can send to the farm on WhatsApp. */
export function basketMessage(
  cart: Cart,
  opts: { pin?: string | null; localNames?: Record<number, string> },
) {
  const lines = cart.lines.map((l) => {
    const local = opts.localNames?.[l.productId];
    return `• ${l.name}${local ? ` (${local})` : ''}, ${l.variantLabel} × ${l.quantity} = ${money(l.lineTotal)}`;
  });
  return [
    'Hello FARMORA, I would like to order:',
    '',
    ...lines,
    '',
    `Estimated total: ${money(cart.pricing.total)}`,
    opts.pin ? `Delivery PIN: ${opts.pin}` : 'Delivery PIN: (please add)',
    '',
    'Please confirm availability and a delivery slot.',
  ].join('\n');
}
