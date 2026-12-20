import { clsx } from 'clsx';
import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router';
import { useUi } from '@/app/UiContext';
import { Icon } from '@/components/ui/Icon';
import { useSession } from '@/features/auth/hooks';
import { useCart } from '@/features/cart/hooks';
import { usePin } from '@/features/delivery/hooks';
import { useWishlist } from '@/features/wishlist/hooks';
import { useT, type MessageKey } from '@/i18n';
import { plural } from '@/lib/format';
import { LanguageToggle } from './LanguageToggle';
import { Logo } from './Logo';

export const NAV: { to: string; label: MessageKey }[] = [
  { to: '/shop', label: 'nav.shop' },
  { to: '/collections', label: 'nav.collections' },
  { to: '/daily-basket', label: 'nav.daily' },
  { to: '/farms', label: 'nav.farms' },
  { to: '/recipes', label: 'nav.recipes' },
];

const iconBtn =
  'relative h-11 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-white px-3 text-sm font-semibold text-forest transition hover:border-leaf';

export function Header() {
  const { openCart, openWishlist, openPin, openSearch } = useUi();
  const { data: cart } = useCart();
  const { data: wishlist } = useWishlist();
  const { data: session } = useSession();
  const [pin] = usePin();
  const { t } = useT();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  const [menuPath, setMenuPath] = useState(location.pathname);
  if (menuPath !== location.pathname) {
    // Close the mobile menu after navigating (adjusting state during render, not in an effect).
    setMenuPath(location.pathname);
    setMenuOpen(false);
  }
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const count = cart?.pricing.itemCount ?? 0;
  const saved = wishlist?.length ?? 0;

  return (
    <header
      className={clsx(
        'sticky top-0 z-40 border-b bg-paper/90 backdrop-blur-lg transition-shadow',
        scrolled ? 'border-line shadow-[0_6px_24px_#1c412d10]' : 'border-transparent',
      )}
    >
      <div className="container-page flex h-[72px] items-center justify-between gap-2 sm:gap-3">
        <div className="flex min-w-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            className="-ml-1.5 grid size-11 shrink-0 place-items-center rounded-full text-forest hover:bg-sage sm:ml-0 xl:hidden"
            aria-label={menuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={menuOpen}
            aria-controls="primary-nav"
            onClick={() => setMenuOpen((v) => !v)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={22} />
          </button>
          <Link to="/" aria-label="FARMORA home" className="min-w-0 rounded-lg">
            <Logo />
          </Link>
        </div>

        <nav aria-label="Primary" className="hidden xl:block">
          <ul className="flex items-center gap-6 whitespace-nowrap">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  className={({ isActive }) =>
                    clsx(
                      'relative py-2 text-[0.95rem] font-semibold transition-colors after:absolute after:inset-x-0 after:-bottom-0.5 after:h-0.5 after:origin-left after:rounded-full after:bg-gold after:transition-transform',
                      isActive
                        ? 'text-forest after:scale-x-100'
                        : 'text-[#4b5d4f] after:scale-x-0 hover:text-forest hover:after:scale-x-100',
                    )
                  }
                >
                  {t(n.label)}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            className={clsx(iconBtn, 'inline-flex w-11 justify-center px-0 sm:w-auto sm:px-3')}
            onClick={openSearch}
            aria-label={t('nav.search')}
          >
            <Icon name="search" size={18} />
            <span className="hidden 2xl:inline">Search</span>
          </button>
          <button
            type="button"
            className={clsx(iconBtn, 'hidden sm:inline-flex')}
            onClick={openPin}
            aria-label={pin ? `Delivery PIN ${pin}. Change` : 'Set delivery PIN code'}
          >
            <Icon name="pin" size={18} />
            <span>{pin ?? t('nav.setPin')}</span>
          </button>
          <button
            type="button"
            className={clsx(iconBtn, 'hidden md:inline-flex')}
            onClick={openWishlist}
            aria-label={`Saved picks, ${plural(saved, 'item')}`}
          >
            <Icon name="heart" size={18} />
            <span className="tabular-nums">{saved}</span>
          </button>
          <Link to={session?.user ? '/account' : '/login'} className={clsx(iconBtn, 'hidden md:inline-flex')}>
            <Icon name="user" size={18} />
            <span className="max-w-24 truncate">
              {session?.user ? session.user.name.split(' ')[0] : t('nav.signIn')}
            </span>
          </Link>
          <button
            type="button"
            onClick={openCart}
            data-basket-target="header"
            className="relative inline-flex h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-forest text-sm font-semibold text-white transition hover:bg-forest-700 sm:px-4"
            aria-label={`Basket, ${plural(count, 'item')}`}
          >
            <Icon name="bag" size={18} />
            <span className="hidden sm:inline">{t('nav.basket')}</span>
            <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-gold px-1 text-[0.7rem] font-bold text-forest-900 tabular-nums ring-2 ring-paper sm:static sm:min-w-6 sm:px-1.5 sm:text-xs sm:ring-0">
              {count}
            </span>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav
          id="primary-nav"
          aria-label="Primary"
          className="animate-fade-up border-t border-line bg-paper xl:hidden"
        >
          <ul className="container-page grid gap-1 py-4">
            {NAV.map((n) => (
              <li key={n.to}>
                <NavLink
                  to={n.to}
                  className={({ isActive }) =>
                    clsx(
                      'block rounded-xl px-3 py-3 text-lg font-semibold',
                      isActive ? 'bg-sage text-forest' : 'text-ink hover:bg-cream',
                    )
                  }
                >
                  {t(n.label)}
                </NavLink>
              </li>
            ))}
            <li className="mt-2 flex flex-wrap gap-2 border-t border-line pt-4">
              <button type="button" onClick={openPin} className={clsx(iconBtn, 'inline-flex')}>
                <Icon name="pin" size={18} /> {pin ? t('nav.deliveringTo', { pin }) : t('nav.setDeliveryPin')}
              </button>
              <Link to={session?.user ? '/account' : '/login'} className={clsx(iconBtn, 'inline-flex')}>
                <Icon name="user" size={18} /> {session?.user ? t('nav.myAccount') : t('nav.signIn')}
              </Link>
              <LanguageToggle className="h-11 border-line bg-white text-sm text-forest hover:border-leaf" />
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
