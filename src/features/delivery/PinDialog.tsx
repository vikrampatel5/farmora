import { useState, type FormEvent } from 'react';
import { deliveryApi } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import type { Serviceability } from '@/api/types';
import { useUi } from '@/app/UiContext';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { track } from '@/lib/analytics';
import { money } from '@/lib/format';
import { PIN_RE, usePin } from './hooks';

export function PinDialog() {
  const { panel, close } = useUi();
  const [pin, setPin] = usePin();
  const [value, setValue] = useState(pin ?? '');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Serviceability | null>(null);
  const [checking, setChecking] = useState(false);
  const open = panel === 'pin';

  // Reset only when the dialog opens; saving a new PIN must not clear the result.
  const [wasOpen, setWasOpen] = useState(open);
  if (wasOpen !== open) {
    setWasOpen(open);
    if (open) {
      setValue(pin ?? '');
      setResult(null);
      setError(null);
    }
  }

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!PIN_RE.test(value)) return setError('Enter a valid 6-digit PIN code.');
    setError(null);
    setChecking(true);
    try {
      const r = await deliveryApi.serviceability(value);
      setResult(r);
      setPin(value);
      track('pin_check', { label: value, value: r.serviceable ? 1 : 0 });
    } catch (err) {
      setError(errorMessage(err));
    } finally {
      setChecking(false);
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      title="Where should we deliver?"
      description="We'll show delivery slots and availability for your area."
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <TextField
          label="PIN code"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, ''))}
          error={error ?? undefined}
          hint="Demo delivery zones: Jabalpur PIN codes starting 4820 (same-day) and nearby Jabalpur district PINs starting 4831, 4832, 4833."
          autoFocus
        />
        <Button type="submit" className="w-full" loading={checking}>
          Check delivery
        </Button>
      </form>
      {result && (
        <div className="mt-4 space-y-3" aria-live="polite">
          <Notice
            tone={result.serviceable ? 'success' : 'warn'}
            title={result.serviceable ? (result.zoneName ?? 'We deliver here') : 'Not yet in your area'}
          >
            {result.message}
            {result.serviceable && result.minimumOrder > 0 && (
              <> Minimum order {money(result.minimumOrder)}.</>
            )}
          </Notice>
          {result.serviceable && (
            <Button variant="secondary" className="w-full" onClick={close}>
              Continue shopping
            </Button>
          )}
        </div>
      )}
    </Dialog>
  );
}
