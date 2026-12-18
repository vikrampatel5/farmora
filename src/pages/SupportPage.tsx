import { Link } from 'react-router';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { ButtonLink } from '@/components/ui/Button';
import { Icon } from '@/components/ui/Icon';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { couponRules, pricingRules } from '@/data/seed';
import { money } from '@/lib/format';

const FAQ = [
  [
    'Where does FARMORA produce come from?',
    'FARMORA grows and sells its own produce. We are not a marketplace, so there are no third-party sellers. Farm and batch details shown today are illustrative while verified records are prepared.',
  ],
  [
    'How do delivery slots work?',
    'Enter your PIN code to see whether we deliver to you. At checkout you pick a date and time window; slots have limited capacity, so a full slot cannot be booked.',
  ],
  [
    'What does delivery cost?',
    `Delivery is ${money(pricingRules.deliveryFee)} on baskets below ${money(pricingRules.freeDeliveryThreshold)} and free above that. A ${money(pricingRules.handlingFee)} handling and packaging fee applies to every order. These are sample rates.`,
  ],
  [
    'Can I pause or skip my Daily Basket?',
    'Yes. From My account → Repeat baskets you can pause, resume, skip the next delivery or cancel at any time.',
  ],
  [
    'What if produce arrives damaged?',
    'Raise a request from My account → Support with your order number and a short description. Our quality and returns policy explains the process.',
  ],
  [
    'Which promo codes are available?',
    couponRules.map((c) => `${c.code}: ${c.description}`).join('. ') + '.',
  ],
  [
    'Are prices and stock live?',
    'Not yet. This preview uses a sample catalogue in INR. Every amount is recalculated when you place an order.',
  ],
];

export default function SupportPage() {
  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title="Help centre"
        description="Answers to common questions about shopping, delivery and Daily Baskets with FARMORA."
      />
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Help centre' }]} />
      <PageHeader
        eyebrow="Here to help"
        title="How can we help?"
        intro="Answers to common questions about shopping with FARMORA."
      />
      <div className="grid gap-10 lg:grid-cols-[1.6fr_1fr]">
        <div className="divide-y divide-line rounded-3xl border border-line bg-white">
          {FAQ.map(([q, a]) => (
            <details key={q} className="group px-6 py-5">
              <summary className="flex list-none items-center justify-between gap-4 text-lg font-semibold text-forest [&::-webkit-details-marker]:hidden">
                {q}
                <Icon name="chevronDown" size={20} className="shrink-0 transition group-open:rotate-180" />
              </summary>
              <p className="mt-3 leading-relaxed text-[#4e5f52]">{a}</p>
            </details>
          ))}
        </div>
        <aside className="space-y-4">
          <div className="rounded-3xl bg-cream p-6">
            <h2 className="display text-2xl">Need a hand with an order?</h2>
            <p className="mt-2 text-muted">
              Raise a request from your account and we'll keep you updated there.
            </p>
            <ButtonLink to="/account/support" className="mt-4">
              Contact support
            </ButtonLink>
          </div>
          <div className="rounded-3xl border border-line p-6">
            <h2 className="font-semibold text-forest">Email us</h2>
            <a
              href="mailto:hello@farmora.in"
              className="mt-1 inline-block text-forest underline underline-offset-4"
            >
              hello@farmora.in
            </a>
            <h2 className="mt-5 font-semibold text-forest">Policies</h2>
            <ul className="mt-2 space-y-1.5">
              {[
                ['shipping', 'Delivery information'],
                ['returns', 'Quality & returns'],
                ['privacy', 'Privacy notice'],
                ['terms', 'Terms of use'],
              ].map(([k, l]) => (
                <li key={k}>
                  <Link to={`/policy/${k}`} className="text-[#4e5f52] hover:text-forest hover:underline">
                    {l}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </aside>
      </div>
    </div>
  );
}
