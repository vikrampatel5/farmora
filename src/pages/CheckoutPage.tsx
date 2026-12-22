import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { accountApi, ordersApi } from '@/api/endpoints';
import { ApiError, errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import type { Address, Cart, PaymentMethod } from '@/api/types';
import { PriceBreakdown } from '@/components/cart/CartSummary';
import { CouponForm } from '@/components/cart/CouponForm';
import { Button, ButtonLink } from '@/components/ui/Button';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { TextAreaField } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Notice } from '@/components/ui/Notice';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAddresses } from '@/features/account/hooks';
import { useCart } from '@/features/cart/hooks';
import { AddressForm } from '@/features/checkout/AddressForm';
import { SlotPicker } from '@/features/checkout/SlotPicker';
import { usePin, useServiceability, useSlots } from '@/features/delivery/hooks';
import { track } from '@/lib/analytics';
import { formatDay } from '@/lib/dates';
import { uid } from '@/lib/id';
import { money } from '@/lib/format';

const STEPS = ['Address', 'Delivery slot', 'Review & pay'];

function Stepper({ step }: { step: number }) {
  return (
    <ol className="mb-8 grid grid-cols-3 gap-2" aria-label="Checkout progress">
      {STEPS.map((s, i) => (
        <li
          key={s}
          aria-current={i === step ? 'step' : undefined}
          className={clsx(
            'border-b-2 pb-2.5 text-sm',
            i <= step ? 'border-gold font-semibold text-forest' : 'border-line text-muted',
          )}
        >
          <span className="mr-1.5 tabular-nums">{String(i + 1).padStart(2, '0')}</span>
          <span className={i === step ? '' : 'hidden sm:inline'}>{s}</span>
        </li>
      ))}
    </ol>
  );
}

function Section({
  title,
  children,
  aside,
}: {
  title: string;
  children: React.ReactNode;
  aside?: React.ReactNode;
}) {
  return (
    <section className="rounded-3xl border border-line bg-white p-5 sm:p-7">
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 className="display text-2xl">{title}</h2>
        {aside}
      </div>
      {children}
    </section>
  );
}

function Summary({ cart }: { cart: Cart }) {
  return (
    <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-3xl border border-line bg-white p-5 sm:p-6">
        <h2 className="display text-2xl">Order summary</h2>
        <ul className="mt-4 max-h-72 space-y-3 overflow-y-auto pr-1">
          {cart.lines.map((l) => (
            <li key={l.id} className="flex items-center gap-3 text-sm">
              <Img
                src={l.image}
                alt=""
                maxWidth={320}
                sizes="44px"
                className="size-11 rounded-lg object-cover"
              />
              <span className="flex-1">
                <span className="block font-semibold text-forest">{l.name}</span>
                <span className="text-muted">
                  {l.variantLabel} × {l.quantity}
                </span>
              </span>
              <span className="font-semibold tabular-nums">{money(l.lineTotal)}</span>
            </li>
          ))}
        </ul>
        <div className="mt-4 border-t border-line pt-4">
          <CouponForm cart={cart} />
        </div>
        <div className="mt-4">
          <PriceBreakdown pricing={cart.pricing} />
        </div>
      </div>
      <p className="flex items-start gap-2 px-2 text-xs text-muted">
        <Icon name="shield" size={16} className="shrink-0" /> Every amount is recalculated from current prices
        when you place your order. We never store card details.
      </p>
    </aside>
  );
}

export default function CheckoutPage() {
  const { data: cart, isLoading, isError, refetch } = useCart();
  const { data: addresses = [], isLoading: loadingAddresses } = useAddresses();
  const { data: config } = useQuery({
    queryKey: qk.checkoutConfig,
    queryFn: ordersApi.config,
    staleTime: Infinity,
  });
  const qc = useQueryClient();
  const toast = useToast();
  const navigate = useNavigate();
  const [, setPin] = usePin();

  const [step, setStep] = useState(0);
  const [addressId, setAddressId] = useState<string | null>(null);
  const [addingRequested, setAdding] = useState(false);
  const [slotId, setSlotId] = useState<string | null>(null);
  const [payment, setPayment] = useState<PaymentMethod>('COD');
  const [note, setNote] = useState('');
  const idempotencyKey = useRef(uid('chk_'));

  const address: Address | undefined =
    addresses.find((a) => a.id === addressId) ?? addresses.find((a) => a.isDefault) ?? addresses[0];
  const adding = addingRequested || (!loadingAddresses && addresses.length === 0);
  const area = useServiceability(address?.pin);
  const slots = useSlots(step >= 1 ? address?.pin : null);
  const slot = slots.data?.find((s) => s.id === slotId);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [step]);

  const total = cart?.lines.length ? cart.pricing.total : null;
  const counted = useRef(false);
  useEffect(() => {
    if (total === null || counted.current) return;
    counted.current = true;
    track('begin_checkout', { value: total });
  }, [total]);

  const place = useMutation({
    mutationFn: () =>
      ordersApi.place(
        { addressId: address!.id, slotId: slotId!, paymentMethod: payment, note },
        idempotencyKey.current,
      ),
    onSuccess: (order) => {
      track('order', { value: order.pricing.total });
      for (const i of order.items) track('order_item', { label: i.productSlug, value: i.quantity });
      idempotencyKey.current = uid('chk_');
      qc.invalidateQueries({ queryKey: qk.cart });
      qc.invalidateQueries({ queryKey: qk.productsAll });
      qc.invalidateQueries({ queryKey: ['product'] });
      qc.invalidateQueries({ queryKey: qk.orders });
      qc.invalidateQueries({ queryKey: qk.wallet });
      qc.invalidateQueries({ queryKey: ['slots'] });
      qc.setQueryData(qk.order(order.id), order);
      navigate(`/account/orders/${order.id}?placed=1`, { replace: true });
    },
    onError: (err) => {
      const code = ApiError.is(err) ? err.code : '';
      toast(errorMessage(err), { tone: 'error' });
      if (code === 'SLOT_FULL' || code === 'SLOT_INVALID') {
        setSlotId(null);
        slots.refetch();
        setStep(1);
      } else if (code === 'INSUFFICIENT_STOCK' || code === 'CART_EMPTY') {
        refetch();
      } else if (code === 'PIN_NOT_SERVICEABLE') {
        setStep(0);
      }
    },
  });

  if (isLoading) {
    return (
      <div className="container-page grid gap-8 py-10 lg:grid-cols-[1.4fr_1fr]">
        <Skeleton className="h-96 rounded-3xl" />
        <Skeleton className="h-96 rounded-3xl" />
      </div>
    );
  }
  if (isError || !cart) return <ErrorState onRetry={() => refetch()} />;
  if (cart.lines.length === 0 && !place.isSuccess) {
    return (
      <div className="container-page py-10">
        <Seo title="Checkout" noindex />
        <EmptyState
          title="Your basket is empty."
          action={<ButtonLink to="/shop">Shop fresh produce</ButtonLink>}
        >
          Add some produce, then come back to choose a delivery slot.
        </EmptyState>
      </div>
    );
  }

  const belowMinimum = area.data?.serviceable && cart.pricing.subtotal < area.data.minimumOrder;
  const canContinueAddress = Boolean(address && area.data?.serviceable && !belowMinimum && !adding);

  return (
    <div className="container-page py-8 md:py-12">
      <Seo title="Checkout" noindex />
      <div className="mb-6 flex items-center justify-between">
        <h1 className="display text-4xl md:text-5xl">Checkout</h1>
        <Link to="/shop" className="text-sm font-semibold text-forest underline-offset-4 hover:underline">
          Continue shopping
        </Link>
      </div>
      <Stepper step={step} />
      <div className="grid gap-8 lg:grid-cols-[1.4fr_1fr]">
        <div className="min-w-0 space-y-5">
          {step === 0 && (
            <Section
              title="Where should we deliver?"
              aside={
                !adding &&
                addresses.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={() => setAdding(true)}>
                    <Icon name="plus" size={16} /> New address
                  </Button>
                )
              }
            >
              {adding ? (
                <AddressForm
                  submitLabel="Save and use this address"
                  onCancel={addresses.length ? () => setAdding(false) : undefined}
                  onSubmit={async (a) => {
                    const saved = await accountApi.addAddress({ ...a, isDefault: true });
                    await qc.invalidateQueries({ queryKey: qk.addresses });
                    setAddressId(saved.id);
                    setPin(saved.pin);
                    setAdding(false);
                  }}
                />
              ) : (
                <fieldset>
                  <legend className="sr-only">Saved addresses</legend>
                  <div className="grid gap-3">
                    {addresses.map((a) => (
                      <label
                        key={a.id}
                        className={clsx(
                          'flex cursor-pointer gap-3 rounded-2xl border p-4 transition',
                          a.id === address?.id ? 'border-forest bg-sage' : 'border-line hover:border-leaf',
                        )}
                      >
                        <input
                          type="radio"
                          name="address"
                          checked={a.id === address?.id}
                          onChange={() => {
                            setAddressId(a.id);
                            setPin(a.pin);
                            setSlotId(null);
                          }}
                          className="mt-1 size-4 accent-forest"
                        />
                        <span className="text-[0.95rem]">
                          <span className="font-semibold text-forest">
                            {a.label} · {a.name}
                          </span>
                          <span className="block text-muted">
                            {a.line1}
                            {a.landmark && `, ${a.landmark}`}, {a.city} {a.pin}
                          </span>
                          <span className="block text-muted">{a.phone}</span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              {address && !adding && area.data && (
                <div className="mt-4" aria-live="polite">
                  {!area.data.serviceable ? (
                    <Notice tone="danger">{area.data.message} Please choose another address.</Notice>
                  ) : belowMinimum ? (
                    <Notice tone="warn">
                      The minimum order for {area.data.zoneName} is {money(area.data.minimumOrder)}. Add{' '}
                      {money(area.data.minimumOrder - cart.pricing.subtotal)} more to continue.
                    </Notice>
                  ) : (
                    <Notice tone="success">{area.data.message}</Notice>
                  )}
                </div>
              )}
              {!adding && (
                <Button
                  size="lg"
                  className="mt-6 w-full sm:w-auto"
                  disabled={!canContinueAddress}
                  onClick={() => setStep(1)}
                >
                  Continue to delivery slot <Icon name="arrow" size={18} />
                </Button>
              )}
            </Section>
          )}

          {step === 1 && (
            <Section
              title="Choose a delivery slot"
              aside={<span className="text-sm text-muted">to {address?.pin}</span>}
            >
              {slots.isLoading ? (
                <Skeleton className="h-48 rounded-2xl" />
              ) : slots.isError ? (
                <ErrorState onRetry={() => slots.refetch()} />
              ) : !slots.data?.some((s) => s.available) ? (
                <Notice tone="warn">All slots for the coming days are full. Please check back soon.</Notice>
              ) : (
                <SlotPicker slots={slots.data} value={slotId} onChange={setSlotId} />
              )}
              <p className="mt-4 text-sm text-muted">
                Slots have limited capacity and are only reserved when you place your order.
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button variant="outline" onClick={() => setStep(0)}>
                  <Icon name="arrowLeft" size={18} /> Back
                </Button>
                <Button size="lg" disabled={!slot?.available} onClick={() => setStep(2)}>
                  Continue to review <Icon name="arrow" size={18} />
                </Button>
              </div>
            </Section>
          )}

          {step === 2 && address && slot && (
            <>
              <Section
                title="Delivery details"
                aside={
                  <Button variant="ghost" size="sm" onClick={() => setStep(0)}>
                    Change
                  </Button>
                }
              >
                <dl className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-bold tracking-[0.12em] text-leaf-700 uppercase">Address</dt>
                    <dd className="mt-1 text-[0.95rem]">
                      <span className="font-semibold text-forest">{address.name}</span>
                      <br />
                      {address.line1}, {address.city} {address.pin}
                      <br />
                      {address.phone}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-bold tracking-[0.12em] text-leaf-700 uppercase">Slot</dt>
                    <dd className="mt-1 text-[0.95rem]">
                      <span className="font-semibold text-forest">
                        {formatDay(slot.date, { weekday: 'long', day: 'numeric', month: 'long' })}
                      </span>
                      <br />
                      {slot.label}
                      <button
                        type="button"
                        className="ml-2 text-sm font-semibold text-forest underline underline-offset-4"
                        onClick={() => setStep(1)}
                      >
                        Change
                      </button>
                    </dd>
                  </div>
                </dl>
                <TextAreaField
                  label="Delivery note (optional)"
                  className="min-h-16"
                  maxLength={200}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  hint="Gate code, floor, or where to leave the basket."
                  wrapperClassName="mt-5"
                />
              </Section>
              <Section title="Payment">
                <fieldset>
                  <legend className="sr-only">Payment method</legend>
                  <div className="grid gap-3">
                    <label
                      className={clsx(
                        'flex cursor-pointer items-start gap-3 rounded-2xl border p-4',
                        payment === 'COD' ? 'border-forest bg-sage' : 'border-line',
                        !config?.codEnabled && 'opacity-50',
                      )}
                    >
                      <input
                        type="radio"
                        name="payment"
                        checked={payment === 'COD'}
                        disabled={!config?.codEnabled}
                        onChange={() => setPayment('COD')}
                        className="mt-1 size-4 accent-forest"
                      />
                      <span>
                        <span className="font-semibold text-forest">Cash on delivery</span>
                        <span className="block text-sm text-muted">
                          Pay by cash or UPI to the delivery partner.
                        </span>
                      </span>
                    </label>
                    <label className="flex cursor-not-allowed items-start gap-3 rounded-2xl border border-line p-4 opacity-60">
                      <input type="radio" name="payment" disabled className="mt-1 size-4" />
                      <span>
                        <span className="font-semibold text-forest">UPI, cards and netbanking</span>
                        <span className="block text-sm text-muted">
                          Coming soon. Online payments are not enabled yet.
                        </span>
                      </span>
                    </label>
                  </div>
                </fieldset>
                {config?.demo && (
                  <Notice tone="warn" className="mt-5">
                    This is a preview order. It is saved only in this browser, no payment is collected and
                    nothing will be delivered.
                  </Notice>
                )}
                <div className="mt-6 flex flex-wrap gap-3">
                  <Button variant="outline" onClick={() => setStep(1)}>
                    <Icon name="arrowLeft" size={18} /> Back
                  </Button>
                  <Button
                    size="lg"
                    className="flex-1 sm:flex-none"
                    loading={place.isPending}
                    onClick={() => place.mutate()}
                  >
                    Place order · {money(cart.pricing.total)}
                  </Button>
                </div>
              </Section>
            </>
          )}
        </div>
        <Summary cart={cart} />
      </div>
    </div>
  );
}
