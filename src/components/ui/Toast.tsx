import { clsx } from 'clsx';
import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { Icon } from './Icon';

type Tone = 'success' | 'error' | 'info';
interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
  action?: { label: string; onClick: () => void };
}
type ToastFn = (message: string, opts?: { tone?: Tone; action?: ToastItem['action'] }) => void;

const ToastContext = createContext<ToastFn>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const seq = useRef(0);

  const dismiss = useCallback((id: number) => setItems((all) => all.filter((t) => t.id !== id)), []);
  const toast = useCallback<ToastFn>(
    (message, opts) => {
      const id = ++seq.current;
      setItems((all) => [
        ...all.slice(-2),
        { id, message, tone: opts?.tone ?? 'success', action: opts?.action },
      ]);
      setTimeout(() => dismiss(id), opts?.tone === 'error' ? 6000 : 3500);
    },
    [dismiss],
  );

  const value = useMemo(() => toast, [toast]);
  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed inset-x-0 bottom-20 z-[100] flex flex-col items-center gap-2 px-4 md:bottom-6"
      >
        {items.map((t) => (
          <div
            key={t.id}
            role={t.tone === 'error' ? 'alert' : 'status'}
            className={clsx(
              'pointer-events-auto flex max-w-md animate-fade-up items-center gap-3 rounded-2xl px-4 py-3 text-sm text-white shadow-soft',
              t.tone === 'error' ? 'bg-danger' : 'bg-forest',
            )}
          >
            <Icon
              name={t.tone === 'error' ? 'alert' : t.tone === 'info' ? 'info' : 'check'}
              size={18}
              className="shrink-0 text-gold"
            />
            <span>{t.message}</span>
            {t.action && (
              <button
                type="button"
                className="ml-1 shrink-0 font-bold text-gold underline-offset-4 hover:underline"
                onClick={() => {
                  t.action!.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </button>
            )}
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="shrink-0 opacity-70 hover:opacity-100"
            >
              <Icon name="close" size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
