import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import type { OrderStatus } from '@/api/types';

export function Panel({
  title,
  action,
  children,
  className,
}: {
  title?: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx('rounded-3xl border border-line bg-white p-5 sm:p-7', className)}>
      {(title || action) && (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          {title && <h2 className="display text-2xl">{title}</h2>}
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export const STATUS_LABEL: Record<OrderStatus, string> = {
  CREATED: 'Created',
  PAYMENT_PENDING: 'Awaiting payment',
  CONFIRMED: 'Confirmed',
  PROCESSING: 'Being prepared',
  PACKED: 'Packed',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REFUND_PENDING: 'Refund pending',
  REFUNDED: 'Refunded',
};

export function StatusPill({ status }: { status: OrderStatus }) {
  const tone =
    status === 'DELIVERED'
      ? 'bg-sage text-forest'
      : status === 'CANCELLED' || status === 'REFUNDED'
        ? 'bg-[#f3e6e4] text-danger'
        : status === 'OUT_FOR_DELIVERY'
          ? 'bg-gold/25 text-forest-900'
          : 'bg-cream text-forest';
  return (
    <span className={clsx('inline-flex rounded-full px-2.5 py-1 text-xs font-bold', tone)}>
      {STATUS_LABEL[status]}
    </span>
  );
}
