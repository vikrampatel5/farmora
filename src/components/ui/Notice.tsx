import { clsx } from 'clsx';
import type { ReactNode } from 'react';
import { Icon } from './Icon';

export function Notice({
  tone = 'info',
  children,
  className,
  title,
}: {
  tone?: 'info' | 'warn' | 'success' | 'danger';
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  const styles = {
    info: 'bg-sage text-[#3d5340] border-[#d6e2cb]',
    warn: 'bg-warn-bg text-warn-ink border-[#f0dfb8]',
    success: 'bg-[#e6f2e3] text-forest border-[#c9e0c2]',
    danger: 'bg-[#fbecea] text-danger border-[#f1d0cb]',
  }[tone];
  return (
    <div
      className={clsx('flex gap-3 rounded-xl border px-4 py-3 text-sm leading-relaxed', styles, className)}
    >
      <Icon
        name={tone === 'warn' || tone === 'danger' ? 'alert' : tone === 'success' ? 'check' : 'info'}
        size={18}
        className="mt-0.5 shrink-0"
      />
      <div>
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}
