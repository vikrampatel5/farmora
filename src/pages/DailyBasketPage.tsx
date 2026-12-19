import { clsx } from 'clsx';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { subscriptionsApi } from '@/api/endpoints';
import { ApiError, errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import type { Frequency, SubscriptionInput } from '@/api/types';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Button } from '@/components/ui/Button';
import { SelectField, TextField } from '@/components/ui/Field';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { slotWindows } from '@/data/seed';
import { useAddresses, useSubscriptions } from '@/features/account/hooks';
import { useSession } from '@/features/auth/hooks';
import { useProducts } from '@/features/catalog/hooks';
import { WEEKDAYS } from '@/lib/dates';
import { money } from '@/lib/format';
import { useLocalPreference } from '@/lib/useLocalPreference';

const FREQUENCIES: { value: Frequency; label: string; text: string }[] = [
  { value: 'DAILY', label: 'Daily', text: 'Fresh essentials every morning' },
  { value: 'ALTERNATE_DAYS', label: 'Alternate days', text: 'Every other day' },
  { value: 'WEEKLY', label: 'Weekly', text: 'One bigger basket a week' },
];

const DEFAULT_DRAFT: SubscriptionInput = {
  name: 'My regular basket',
  frequency: 'WEEKLY',
  weekday: 6,
  slotLabel: slotWindows[0]!.label,
  householdSize: 2,
  addressId: null,
  items: [
    { productId: 1, variantId: '1-500g', quantity: 1 },
    { productId: 2, variantId: '2-1kg', quantity: 1 },
    { productId: 4, variantId: '4-1bunch', quantity: 1 },
    { productId: 7, variantId: '7-6pcs', quantity: 1 },
    { productId: 10, variantId: '10-1bunch', quantity: 1 },
  ],
};

export default function DailyBasketPage() {
  const [params] = useSearchParams();
  const editId = params.get('edit');
  const { data: session } = useSession();
  const { data: products, isLoading } = useProducts({ size: 100, inStock: true });
  const { data: subs } = useSubscriptions();
  const { data: addresses = [] } = useAddresses();
  const [draft, setDraft] = useLocalPreference<SubscriptionInput>('farmora:daily-draft', DEFAULT_DRAFT);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const editing = subs?.find((s) => s.id === editId);

  useEffect(() => {
    if (editing) {
      const { name, frequency, weekday, slotLabel, householdSize, addressId, items } = editing;
      setDraft({ name, frequency, weekday, slotLabel, householdSize, addressId, items });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  const set = (patch: Partial<SubscriptionInput>) => setDraft({ ...draft, ...patch });
  const qtyOf = (productId: number) => draft.items.find((i) => i.productId === productId);
  const setItem = (productId: number, variantId: string, quantity: number) => {
    const rest = draft.items.filter((i) => i.productId !== productId);
    set({ items: quantity > 0 ? [...rest, { productId, variantId, quantity }] : rest });
  };

  const estimate = useMemo(
    () =>
      draft.items.reduce((s, i) => {
        const v = products?.items
          .find((p) => p.id === i.productId)
          ?.variants.find((x) => x.id === i.variantId);
        return s + (v ? v.price * i.quantity : 0);
      }, 0),
    [draft.items, products],
  );
  const perWeek =
    estimate * (draft.frequency === 'DAILY' ? 7 : draft.frequency === 'ALTERNATE_DAYS' ? 3.5 : 1);

  const save = useMutation({
    mutationFn: () => (editing ? subscriptionsApi.update(editing.id, draft) : subscriptionsApi.create(draft)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.subscriptions });
      setDraft(DEFAULT_DRAFT);
      toast(editing ? 'Daily Basket updated' : 'Daily Basket saved');
      navigate('/account/subscriptions');
    },
    onError: (err) => {
      setErrors(ApiError.is(err) ? err.fieldErrors : {});
      toast(errorMessage(err), { tone: 'error' });
    },
  });

  const onSave = () => {
    if (!session?.user) {
      navigate(`/login?next=${encodeURIComponent('/daily-basket')}`);
      return;
    }
    save.mutate();
  };

  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title="Daily Basket"
        description="Build a repeat basket of fresh FARMORA produce, delivered daily, on alternate days or weekly. Pause or skip any time."
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Daily Basket' }]} />
      <PageHeader
        eyebrow="A routine that works for you"
        title={editing ? `Edit “${editing.name}”` : 'Your Daily Basket.'}
        intro="Choose your essentials and how often you'd like them. Pause, skip or change your basket whenever plans change."
      />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <section className="rounded-3xl border border-line bg-white p-6">
            <h2 className="display text-2xl">Basket preferences</h2>
            <div className="mt-5 space-y-5">
              <TextField
                label="Basket name"
                value={draft.name}
                maxLength={60}
                onChange={(e) => set({ name: e.target.value })}
                error={errors.name}
              />
              <fieldset>
                <legend className="text-sm font-semibold text-[#3f5143]">How often?</legend>
                <div className="mt-2 grid gap-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                  {FREQUENCIES.map((f) => (
                    <label
                      key={f.value}
                      className={clsx(
                        'cursor-pointer rounded-2xl border p-3 transition has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-gold-700',
                        draft.frequency === f.value
                          ? 'border-forest bg-sage'
                          : 'border-line hover:border-leaf',
                      )}
                    >
                      <input
                        type="radio"
                        name="frequency"
                        className="sr-only"
                        checked={draft.frequency === f.value}
                        onChange={() => set({ frequency: f.value })}
                      />
                      <span className="block font-semibold text-forest">{f.label}</span>
                      <span className="text-xs text-muted">{f.text}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
              <div className="grid gap-4 sm:grid-cols-2">
                {draft.frequency === 'WEEKLY' && (
                  <SelectField
                    label="Delivery day"
                    value={draft.weekday}
                    onChange={(e) => set({ weekday: Number(e.target.value) })}
                  >
                    {WEEKDAYS.map((d, i) => (
                      <option key={d} value={i}>
                        {d}
                      </option>
                    ))}
                  </SelectField>
                )}
                <SelectField
                  label="Preferred time"
                  value={draft.slotLabel}
                  onChange={(e) => set({ slotLabel: e.target.value })}
                >
                  {slotWindows.map((w) => (
                    <option key={w.key}>{w.label}</option>
                  ))}
                </SelectField>
                <SelectField
                  label="Household size"
                  value={draft.householdSize}
                  onChange={(e) => set({ householdSize: Number(e.target.value) })}
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>
                      {n === 5 ? '5+ people' : `${n} ${n === 1 ? 'person' : 'people'}`}
                    </option>
                  ))}
                </SelectField>
                {session?.user && addresses.length > 0 && (
                  <SelectField
                    label="Deliver to"
                    value={draft.addressId ?? ''}
                    onChange={(e) => set({ addressId: e.target.value || null })}
                  >
                    <option value="">Choose later</option>
                    {addresses.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.label} · {a.pin}
                      </option>
                    ))}
                  </SelectField>
                )}
              </div>
            </div>
            <div className="mt-6 rounded-2xl bg-cream p-4">
              <div className="flex items-baseline justify-between">
                <span className="text-muted">Each delivery</span>
                <span className="text-2xl font-bold text-forest">{money(estimate)}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between text-sm">
                <span className="text-muted">About per week</span>
                <span className="font-semibold">{money(Math.round(perWeek))}</span>
              </div>
            </div>
            {errors.items && <p className="mt-3 text-sm font-semibold text-danger">{errors.items}</p>}
            <Button
              size="lg"
              className="mt-5 w-full"
              loading={save.isPending}
              onClick={onSave}
              disabled={draft.items.length === 0}
            >
              {session?.user
                ? editing
                  ? 'Save changes'
                  : 'Save my Daily Basket'
                : 'Sign in to save your basket'}
            </Button>
            <Notice className="mt-4">
              We'll remind you before each delivery. Automatic recurring orders and payments are not switched
              on yet, so nothing is charged.
            </Notice>
          </section>
          {session?.user && (subs?.length ?? 0) > 0 && (
            <p className="text-center text-sm">
              <Link
                to="/account/subscriptions"
                className="font-semibold text-forest underline underline-offset-4"
              >
                Manage your existing baskets
              </Link>
            </p>
          )}
        </div>

        <section aria-labelledby="essentials" className="rounded-3xl border border-line bg-white p-6">
          <div className="flex items-center justify-between gap-3">
            <h2 id="essentials" className="display text-2xl">
              Choose your essentials
            </h2>
            <span className="text-sm text-muted">
              {draft.items.reduce((s, i) => s + i.quantity, 0)} items
            </span>
          </div>
          {isLoading ? (
            <div className="mt-5 space-y-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-16 rounded-2xl" />
              ))}
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-line">
              {products?.items.map((p) => {
                const item = qtyOf(p.id);
                const variantId = item?.variantId ?? p.defaultVariantId;
                const v = p.variants.find((x) => x.id === variantId)!;
                return (
                  <li key={p.id} className="flex flex-wrap items-center gap-3 py-3">
                    <Img
                      src={p.image}
                      alt=""
                      maxWidth={320}
                      sizes="52px"
                      className="size-13 rounded-xl object-cover"
                    />
                    <div className="min-w-32 flex-1">
                      <p className="font-semibold text-forest">{p.name}</p>
                      <p className="text-sm text-muted">{money(v.price)}</p>
                    </div>
                    {p.variants.length > 1 && (
                      <>
                        <label htmlFor={`v-${p.id}`} className="sr-only">
                          Pack size for {p.name}
                        </label>
                        <select
                          id={`v-${p.id}`}
                          value={variantId}
                          onChange={(e) => setItem(p.id, e.target.value, item?.quantity ?? 0)}
                          className="h-9 rounded-full border border-line bg-white px-3 text-sm"
                        >
                          {p.variants.map((x) => (
                            <option key={x.id} value={x.id} disabled={x.stock <= 0}>
                              {x.label}
                            </option>
                          ))}
                        </select>
                      </>
                    )}
                    <QuantityStepper
                      size="sm"
                      label={p.name}
                      value={item?.quantity ?? 0}
                      max={10}
                      onChange={(q) => setItem(p.id, variantId, q)}
                    />
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
