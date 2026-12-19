import { clsx } from 'clsx';
import {
  forwardRef,
  useId,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';

const control =
  'w-full rounded-xl border bg-white px-3.5 py-2.5 text-[0.95rem] text-ink placeholder:text-[#8c978d] transition focus:border-leaf focus:outline-none focus:ring-3 focus:ring-leaf/25 disabled:bg-cream';

interface FieldShellProps {
  label: string;
  error?: string;
  hint?: ReactNode;
  required?: boolean;
  children: (ids: { id: string; describedBy?: string; invalid: boolean }) => ReactNode;
  className?: string;
}

export function FieldShell({ label, error, hint, required, children, className }: FieldShellProps) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errId = error ? `${id}-err` : undefined;
  const describedBy = [hintId, errId].filter(Boolean).join(' ') || undefined;
  return (
    <div className={clsx('grid gap-1.5', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-[#3f5143]">
        {label}
        {required && (
          <span aria-hidden="true" className="text-danger">
            {' '}
            *
          </span>
        )}
      </label>
      {children({ id, describedBy, invalid: Boolean(error) })}
      {hint && !error && (
        <p id={hintId} className="text-xs text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={errId} className="text-xs font-semibold text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

type Common = { label: string; error?: string; hint?: ReactNode; wrapperClassName?: string };

export const TextField = forwardRef<HTMLInputElement, Common & InputHTMLAttributes<HTMLInputElement>>(
  function TextField({ label, error, hint, wrapperClassName, className, required, ...rest }, ref) {
    return (
      <FieldShell label={label} error={error} hint={hint} required={required} className={wrapperClassName}>
        {({ id, describedBy, invalid }) => (
          <input
            ref={ref}
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            aria-required={required || undefined}
            className={clsx(control, invalid ? 'border-danger' : 'border-line', className)}
            {...rest}
          />
        )}
      </FieldShell>
    );
  },
);

export const TextAreaField = forwardRef<
  HTMLTextAreaElement,
  Common & TextareaHTMLAttributes<HTMLTextAreaElement>
>(function TextAreaField({ label, error, hint, wrapperClassName, className, required, ...rest }, ref) {
  return (
    <FieldShell label={label} error={error} hint={hint} required={required} className={wrapperClassName}>
      {({ id, describedBy, invalid }) => (
        <textarea
          ref={ref}
          id={id}
          aria-describedby={describedBy}
          aria-invalid={invalid || undefined}
          aria-required={required || undefined}
          className={clsx(control, 'min-h-24', invalid ? 'border-danger' : 'border-line', className)}
          {...rest}
        />
      )}
    </FieldShell>
  );
});

export const SelectField = forwardRef<HTMLSelectElement, Common & SelectHTMLAttributes<HTMLSelectElement>>(
  function SelectField(
    { label, error, hint, wrapperClassName, className, required, children, ...rest },
    ref,
  ) {
    return (
      <FieldShell label={label} error={error} hint={hint} required={required} className={wrapperClassName}>
        {({ id, describedBy, invalid }) => (
          <select
            ref={ref}
            id={id}
            aria-describedby={describedBy}
            aria-invalid={invalid || undefined}
            className={clsx(control, 'appearance-auto', invalid ? 'border-danger' : 'border-line', className)}
            {...rest}
          >
            {children}
          </select>
        )}
      </FieldShell>
    );
  },
);

export function Checkbox({
  label,
  description,
  ...rest
}: { label: ReactNode; description?: ReactNode } & InputHTMLAttributes<HTMLInputElement>) {
  const id = useId();
  return (
    <div className="flex gap-3">
      <input id={id} type="checkbox" className="mt-1 size-4.5 shrink-0 accent-forest" {...rest} />
      <label htmlFor={id} className="text-[0.95rem] text-ink">
        <span className="font-medium">{label}</span>
        {description && <span className="block text-sm text-muted">{description}</span>}
      </label>
    </div>
  );
}
