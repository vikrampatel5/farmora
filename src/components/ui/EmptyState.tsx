import type { ReactNode } from 'react';
import { Icon, type IconName } from './Icon';

export function EmptyState({
  icon = 'basket',
  title,
  children,
  action,
}: {
  icon?: IconName;
  title: string;
  children?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-sage text-forest">
        <Icon name={icon} size={28} />
      </span>
      <h3 className="display mt-5 text-2xl">{title}</h3>
      {children && <div className="mt-2 max-w-sm text-muted">{children}</div>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = 'We could not load this.',
  message,
  onRetry,
}: {
  title?: string;
  message?: string;
  onRetry?: () => void;
}) {
  return (
    <div role="alert" className="flex flex-col items-center px-6 py-14 text-center">
      <span className="grid size-16 place-items-center rounded-full bg-[#fbecea] text-danger">
        <Icon name="alert" size={28} />
      </span>
      <h3 className="display mt-5 text-2xl">{title}</h3>
      {message && <p className="mt-2 max-w-sm text-muted">{message}</p>}
      {onRetry && (
        <button type="button" onClick={onRetry} className="link-underline mt-6">
          Try again
        </button>
      )}
    </div>
  );
}
