import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { ApiError, errorMessage } from '@/api/errors';
import type { AddressInput } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { addressSchema, type AddressValues } from '@/lib/validation';

export function AddressForm({
  defaults,
  submitLabel = 'Save address',
  onSubmit,
  onCancel,
}: {
  defaults?: Partial<AddressValues>;
  submitLabel?: string;
  onSubmit: (a: AddressInput) => Promise<unknown>;
  onCancel?: () => void;
}) {
  const { register, handleSubmit, setError, formState } = useForm<AddressValues>({
    resolver: zodResolver(addressSchema),
    defaultValues: { label: 'Home', city: 'Jabalpur', landmark: '', ...defaults },
  });
  const e = formState.errors;
  return (
    <form
      noValidate
      className="space-y-4"
      onSubmit={handleSubmit(async (v) => {
        try {
          await onSubmit(v);
        } catch (err) {
          if (ApiError.is(err) && Object.keys(err.fieldErrors).length) {
            for (const [k, m] of Object.entries(err.fieldErrors))
              setError(k as keyof AddressValues, { message: m });
          } else setError('line1', { message: errorMessage(err) });
        }
      })}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField
          label="Full name"
          autoComplete="name"
          required
          {...register('name')}
          error={e.name?.message}
        />
        <TextField
          label="Mobile number"
          type="tel"
          inputMode="numeric"
          autoComplete="tel-national"
          maxLength={10}
          required
          {...register('phone')}
          error={e.phone?.message}
          hint="10-digit number for the delivery partner"
        />
      </div>
      <TextField
        label="House, street and area"
        autoComplete="street-address"
        required
        {...register('line1')}
        error={e.line1?.message}
      />
      <TextField label="Landmark (optional)" {...register('landmark')} error={e.landmark?.message} />
      <div className="grid gap-4 sm:grid-cols-3">
        <TextField
          label="City"
          autoComplete="address-level2"
          required
          {...register('city')}
          error={e.city?.message}
        />
        <TextField
          label="PIN code"
          inputMode="numeric"
          autoComplete="postal-code"
          maxLength={6}
          required
          {...register('pin')}
          error={e.pin?.message}
        />
        <SelectField label="Save as" {...register('label')}>
          <option>Home</option>
          <option>Work</option>
          <option>Other</option>
        </SelectField>
      </div>
      <div className="flex gap-3">
        <Button type="submit" loading={formState.isSubmitting}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button variant="ghost" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
