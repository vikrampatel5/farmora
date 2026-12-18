import { clsx } from 'clsx';
import { Icon } from './Icon';

export function QuantityStepper({
  value,
  onChange,
  max = 50,
  min = 0,
  label,
  size = 'md',
  disabled,
}: {
  value: number;
  onChange: (next: number) => void;
  max?: number;
  min?: number;
  label: string;
  size?: 'sm' | 'md';
  disabled?: boolean;
}) {
  const btn = clsx(
    'grid place-items-center rounded-full text-forest transition hover:bg-sage disabled:opacity-40 disabled:hover:bg-transparent',
    size === 'sm' ? 'size-7' : 'size-9',
  );
  return (
    <div
      role="group"
      aria-label={label}
      className={clsx(
        'inline-flex items-center gap-1 rounded-full border border-line bg-white p-0.5',
        disabled && 'opacity-60',
      )}
    >
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value - 1)}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label}`}
      >
        <Icon name={value <= 1 && min === 0 ? 'trash' : 'minus'} size={size === 'sm' ? 14 : 16} />
      </button>
      <output
        aria-live="polite"
        className={clsx(
          'min-w-6 text-center font-bold tabular-nums text-forest',
          size === 'sm' ? 'text-sm' : 'text-base',
        )}
      >
        {value}
      </output>
      <button
        type="button"
        className={btn}
        onClick={() => onChange(value + 1)}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label}`}
      >
        <Icon name="plus" size={size === 'sm' ? 14 : 16} />
      </button>
    </div>
  );
}
