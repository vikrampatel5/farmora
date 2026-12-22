import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { accountApi } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { useUi } from '@/app/UiContext';
import { Button, ButtonLink } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState, ErrorState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/features/auth/hooks';
import { useCart } from '@/features/cart/hooks';
import { useProducts } from '@/features/catalog/hooks';
import { usePin, useServiceability } from '@/features/delivery/hooks';
import { useT } from '@/i18n';
import { plural } from '@/lib/format';
import { track } from '@/lib/analytics';
import { basketMessage, whatsappUrl } from '@/lib/whatsapp';
import { CartLineItem } from './CartLineItem';
import { FreeDeliveryProgress, PriceBreakdown } from './CartSummary';
import { CouponForm } from './CouponForm';

export function CartDrawer() {
  const { panel, close, openPin } = useUi();
  const { data: cart, isLoading, isError, refetch } = useCart();
  const { data: session } = useSession();
  const [pin] = usePin();
  const { data: area } = useServiceability(pin);
  const navigate = useNavigate();
  const toast = useToast();
  const [saving, setSaving] = useState(false);
  const [listName, setListName] = useState('');
  const open = panel === 'cart';
  const { t } = useT();
  const { data: catalogue } = useProducts({ size: 100 });
  const count = cart?.pricing.itemCount ?? 0;

  const saveList = async (e: FormEvent) => {
    e.preventDefault();
    if (!listName.trim()) return;
    try {
      await accountApi.createList(listName.trim(), true);
      toast(`Saved as “${listName.trim()}”`);
      setListName('');
      setSaving(false);
    } catch (err) {
      toast(errorMessage(err), { tone: 'error' });
    }
  };

  return (
    <Dialog
      open={open}
      onClose={close}
      variant="drawer"
      title={t('cart.title')}
      description={cart ? `${plural(count, 'item')} · ${plural(cart.lines.length, 'product')}` : undefined}
      footer={
        cart && cart.lines.length > 0 ? (
          <div className="space-y-3">
            <PriceBreakdown pricing={cart.pricing} compact />
            <Button
              size="lg"
              className="w-full"
              onClick={() => {
                close();
                navigate('/checkout');
              }}
            >
              {t('cart.checkout')} <Icon name="arrow" size={18} />
            </Button>
            <a
              href={whatsappUrl(
                basketMessage(cart, {
                  pin,
                  localNames: Object.fromEntries(
                    (catalogue?.items ?? []).filter((p) => p.localName).map((p) => [p.id, p.localName!]),
                  ),
                }),
              )}
              target="_blank"
              rel="noopener noreferrer"
              title={t('cart.whatsappHint')}
              onClick={() => track('whatsapp', { value: cart.pricing.total })}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-full border border-[#25d366]/50 bg-[#f1fbf4] text-sm font-semibold text-[#0f5a2c] transition hover:border-[#25d366]"
            >
              <Icon name="whatsapp" size={18} /> {t('cart.whatsapp')}
              <span className="sr-only"> (opens WhatsApp)</span>
            </a>
          </div>
        ) : undefined
      }
    >
      {isLoading ? (
        <div className="space-y-4 py-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex gap-3">
              <Skeleton className="size-18 rounded-xl" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-2/3" />
                <Skeleton className="h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : isError || !cart ? (
        <ErrorState message="Your basket could not be loaded." onRetry={() => refetch()} />
      ) : cart.lines.length === 0 ? (
        <EmptyState
          title={t('cart.emptyTitle')}
          action={
            <ButtonLink to="/shop" onClick={close}>
              {t('cart.shop')}
            </ButtonLink>
          }
        >
          {t('cart.emptyText')}
        </EmptyState>
      ) : (
        <div className="space-y-4">
          <FreeDeliveryProgress pricing={cart.pricing} />
          <button
            type="button"
            onClick={openPin}
            className="flex w-full items-center gap-2 rounded-xl border border-line px-3.5 py-2.5 text-left text-sm hover:border-leaf"
          >
            <Icon name="pin" size={18} className="text-leaf-700" />
            <span className="flex-1">
              {pin ? (
                area ? (
                  <span className={area.serviceable ? 'text-forest' : 'text-danger'}>
                    {area.serviceable ? `Delivering to ${pin}` : `We don't deliver to ${pin} yet`}
                  </span>
                ) : (
                  `PIN ${pin}`
                )
              ) : (
                'Check delivery to your PIN code'
              )}
            </span>
            <span className="font-semibold text-forest">{pin ? 'Change' : 'Check'}</span>
          </button>
          <ul aria-label="Items in your basket">
            {cart.lines.map((l) => (
              <CartLineItem key={l.id} line={l} onNavigate={close} />
            ))}
          </ul>
          <CouponForm cart={cart} />
          {session?.user &&
            (saving ? (
              <form onSubmit={saveList} className="flex gap-2">
                <label htmlFor="list-name" className="sr-only">
                  List name
                </label>
                <input
                  id="list-name"
                  autoFocus
                  value={listName}
                  maxLength={60}
                  onChange={(e) => setListName(e.target.value)}
                  placeholder="e.g. Weekly staples"
                  className="h-10 min-w-0 flex-1 rounded-xl border border-line px-3 text-sm focus:border-leaf focus:ring-3 focus:ring-leaf/25 focus:outline-none"
                />
                <Button type="submit" size="sm" variant="secondary">
                  Save
                </Button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSaving(true)}
                className="text-sm font-semibold text-forest underline-offset-4 hover:underline"
              >
                Save this basket as a shopping list
              </button>
            ))}
          <p className="text-xs leading-relaxed text-muted">
            Prices are recalculated when you place your order. Sample delivery rates: ₹29 below ₹499, free
            above, plus ₹5 handling.
          </p>
        </div>
      )}
    </Dialog>
  );
}
