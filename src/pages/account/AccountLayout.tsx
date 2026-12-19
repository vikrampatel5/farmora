import { clsx } from 'clsx';
import { NavLink, Outlet, useNavigate } from 'react-router';
import { Icon, type IconName } from '@/components/ui/Icon';
import { Seo } from '@/components/ui/Seo';
import { useToast } from '@/components/ui/Toast';
import { useLogout, useSession } from '@/features/auth/hooks';

const LINKS: { to: string; label: string; icon: IconName; end?: boolean }[] = [
  { to: '/account', label: 'Overview', icon: 'home', end: true },
  { to: '/account/orders', label: 'Orders', icon: 'package' },
  { to: '/account/subscriptions', label: 'Repeat baskets', icon: 'repeat' },
  { to: '/account/addresses', label: 'Addresses', icon: 'pin' },
  { to: '/account/lists', label: 'Shopping lists', icon: 'basket' },
  { to: '/account/wallet', label: 'Rewards', icon: 'star' },
  { to: '/account/notifications', label: 'Notifications', icon: 'mail' },
  { to: '/account/support', label: 'Support', icon: 'info' },
  { to: '/account/profile', label: 'Profile', icon: 'user' },
];

export default function AccountLayout() {
  const { data: session } = useSession();
  const logout = useLogout();
  const navigate = useNavigate();
  const toast = useToast();
  return (
    <div className="container-page py-8 md:py-12">
      <Seo title="My account" noindex />
      <div className="mb-8">
        <span className="eyebrow">Your FARMORA space</span>
        <h1 className="display mt-3 text-4xl md:text-5xl">Hello, {session?.user.name.split(' ')[0]}.</h1>
      </div>
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <nav aria-label="Account" className="-mx-4 overflow-x-auto px-4 lg:mx-0 lg:overflow-visible lg:px-0">
          <ul className="flex gap-2 lg:flex-col lg:gap-1">
            {LINKS.map((l) => (
              <li key={l.to}>
                <NavLink
                  to={l.to}
                  end={l.end}
                  className={({ isActive }) =>
                    clsx(
                      'flex items-center gap-2.5 rounded-full px-4 py-2.5 text-sm font-semibold whitespace-nowrap transition lg:rounded-xl',
                      isActive
                        ? 'bg-forest text-white'
                        : 'border border-line text-[#4e5f52] hover:bg-cream hover:text-forest lg:border-0',
                    )
                  }
                >
                  <Icon name={l.icon} size={18} />
                  {l.label}
                </NavLink>
              </li>
            ))}
            <li className="lg:mt-3 lg:border-t lg:border-line lg:pt-3">
              <button
                type="button"
                onClick={() =>
                  logout.mutate(undefined, {
                    onSettled: () => {
                      toast('You have been signed out', { tone: 'info' });
                      navigate('/');
                    },
                  })
                }
                className="flex items-center gap-2.5 rounded-full border border-line px-4 py-2.5 text-sm font-semibold whitespace-nowrap text-[#4e5f52] hover:text-danger lg:rounded-xl lg:border-0"
              >
                <Icon name="logout" size={18} /> Sign out
              </button>
            </li>
          </ul>
        </nav>
        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  );
}
