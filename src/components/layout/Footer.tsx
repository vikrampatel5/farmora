import { Link } from 'react-router';
import { NewsletterForm } from '@/features/support/NewsletterForm';
import { Logo } from './Logo';

const cols = [
  {
    title: 'Discover',
    links: [
      ['/shop', 'Shop produce'],
      ['/collections', 'Collections'],
      ['/daily-basket', 'Daily Basket'],
      ['/farms', 'Our farms'],
      ['/harvest', 'Harvest records'],
      ['/seasons', 'Seasonal calendar'],
      ['/recipes', 'Recipes'],
    ],
  },
  {
    title: 'Help',
    links: [
      ['/support', 'Help centre'],
      ['/policy/shipping', 'Delivery information'],
      ['/policy/returns', 'Quality & returns'],
      ['/policy/privacy', 'Privacy notice'],
      ['/policy/terms', 'Terms of use'],
    ],
  },
  {
    title: 'Your account',
    links: [
      ['/account', 'My account'],
      ['/account/orders', 'Orders'],
      ['/account/subscriptions', 'Repeat baskets'],
      ['/wishlist', 'Saved picks'],
    ],
  },
];

export function Footer() {
  return (
    <footer className="bg-forest-900 text-[#f5f2e8]">
      <div className="container-page grid gap-10 py-14 lg:grid-cols-[1.4fr_2fr]">
        <div>
          <Logo inverse />
          <p className="mt-5 max-w-sm leading-relaxed text-[#c8d5c5]">
            FARMORA is Ambika Farm's farm-to-home service, starting in Jabalpur, Madhya Pradesh. Growing a
            closer connection between the farm, the food and the families who enjoy it.
          </p>
          <div className="mt-7 max-w-md">
            <p className="font-display text-xl text-cream">A little freshness in your inbox.</p>
            <p className="mt-1 text-sm text-[#b8c7b5]">
              Seasonal picks, harvest notes and stories from FARMORA.
            </p>
            <NewsletterForm inverse />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {cols.map((c) => (
            <nav key={c.title} aria-label={c.title}>
              <h2 className="text-xs font-bold tracking-[0.18em] text-[#e9c477] uppercase">{c.title}</h2>
              <ul className="mt-4 grid gap-2.5">
                {c.links.map(([to, label]) => (
                  <li key={to}>
                    <Link to={to!} className="text-[0.95rem] text-[#d3ddd0] transition hover:text-[#edc36c]">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
          <div className="col-span-2 sm:col-span-3">
            <h2 className="text-xs font-bold tracking-[0.18em] text-[#e9c477] uppercase">Talk to us</h2>
            <a
              href="mailto:hello@farmora.in"
              className="mt-3 inline-block text-[0.95rem] text-[#d3ddd0] hover:text-[#edc36c]"
            >
              hello@farmora.in
            </a>
          </div>
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="container-page flex flex-col gap-2 py-5 text-sm text-[#b8c7b5] sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} FARMORA by Ambika Farm. All rights reserved.</span>
          <span>Prices in INR · Sample catalogue</span>
          <span>Growing a fresher tomorrow.</span>
        </div>
      </div>
    </footer>
  );
}
