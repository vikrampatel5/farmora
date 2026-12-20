import { clsx } from 'clsx';
import { NavLink } from 'react-router';
import { useUi } from '@/app/UiContext';
import { Icon, type IconName } from '@/components/ui/Icon';
import { useCart } from '@/features/cart/hooks';
import { useT, type MessageKey } from '@/i18n';

const items: { to: string; label: MessageKey; icon: IconName; end?: boolean }[] = [
  { to: '/', label: 'nav.home', icon: 'home', end: true },
  { to: '/shop', label: 'nav.shop', icon: 'grid' },
  { to: '/daily-basket', label: 'nav.dailyShort', icon: 'repeat' },
  { to: '/account', label: 'nav.account', icon: 'user' },
];

export function MobileNav() {
  const { openCart } = useUi();
  const { t } = useT();
  const { data } = useCart();
  const count = data?.pricing.itemCount ?? 0;
  const linkClass = ({ isActive }: { isActive: boolean }) =>
    clsx(
      'flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[0.7rem] font-semibold',
      isActive ? 'text-forest' : 'text-[#66746a]',
    );
  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-paper/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      <ul className="flex">
        {items.slice(0, 2).map((i) => (
          <li key={i.to} className="flex flex-1">
            <NavLink to={i.to} end={i.end} className={linkClass}>
              <Icon name={i.icon} size={22} />
              {t(i.label)}
            </NavLink>
          </li>
        ))}
        <li className="flex flex-1">
          <button
            type="button"
            onClick={openCart}
            data-basket-target="mobile"
            className="flex flex-1 flex-col items-center gap-0.5 py-1.5 text-[0.7rem] font-semibold text-[#66746a]"
          >
            <span className="relative">
              <Icon name="bag" size={22} />
              {count > 0 && (
                <span className="absolute -top-1.5 -right-2.5 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.65rem] font-bold text-forest-900">
                  {count}
                </span>
              )}
            </span>
            {t('nav.basket')}
          </button>
        </li>
        {items.slice(2).map((i) => (
          <li key={i.to} className="flex flex-1">
            <NavLink to={i.to} className={linkClass}>
              <Icon name={i.icon} size={22} />
              {t(i.label)}
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
