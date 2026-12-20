import { clsx } from 'clsx';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Icon } from './Icon';

interface DialogProps {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  variant?: 'center' | 'drawer' | 'sheet';
  className?: string;
}

/**
 * Built on the native <dialog> element: focus is moved inside and trapped,
 * Escape closes it, and the rest of the page becomes inert while it is open.
 */
export function Dialog({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  variant = 'center',
  className,
}: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();
  const returnFocus = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      returnFocus.current = document.activeElement as HTMLElement | null;
      el.showModal();
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && el.open) {
      el.close();
    }
    return () => {
      if (!open) return;
      document.documentElement.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    if (open) return;
    document.documentElement.style.overflow = '';
    returnFocus.current?.focus?.();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className={clsx(
        'm-0 bg-paper p-0 text-ink backdrop:bg-transparent open:flex open:flex-col',
        variant === 'drawer'
          ? 'ml-auto h-dvh max-h-none w-full max-w-[460px] animate-slide-in shadow-soft'
          : variant === 'sheet'
            ? 'mt-auto max-h-[88dvh] w-full max-w-none animate-sheet-up rounded-t-3xl pb-[env(safe-area-inset-bottom)] shadow-soft sm:m-auto sm:w-[calc(100%-2rem)] sm:max-w-2xl sm:animate-fade-up sm:rounded-2xl sm:pb-0'
            : 'm-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-lg animate-fade-up rounded-2xl shadow-soft',
        className,
      )}
    >
      {open && (
        <>
          <header className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
            <div>
              <h2 id={titleId} className="display text-2xl">
                {title}
              </h2>
              {description && (
                <p id={descId} className="mt-1 text-sm text-muted">
                  {description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-10 shrink-0 place-items-center rounded-full bg-cream text-forest transition hover:bg-sage"
              aria-label="Close"
            >
              <Icon name="close" size={18} />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4 sm:px-6">{children}</div>
          {footer && <footer className="border-t border-line bg-paper px-5 py-4 sm:px-6">{footer}</footer>}
        </>
      )}
    </dialog>
  );
}
