import { useParams } from 'react-router';
import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Notice } from '@/components/ui/Notice';
import { PageHeader } from '@/components/ui/PageHeader';
import { Seo } from '@/components/ui/Seo';
import { AnalyticsChoice } from '@/features/analytics/AnalyticsChoice';
import { pricingRules } from '@/data/seed';
import { money } from '@/lib/format';
import NotFoundPage from './NotFoundPage';

const POLICIES: Record<string, { title: string; sections: [string, string][] }> = {
  shipping: {
    title: 'Delivery information',
    sections: [
      [
        'Where we deliver',
        'We are starting with selected PIN codes in Jabalpur, Madhya Pradesh, and will add more cities and states over time. Enter your PIN code in the header to check your area.',
      ],
      [
        'Slots',
        'Choose a date and a time window at checkout. Each slot has limited capacity. Same-day slots are offered only in some areas and must start at least three hours after you order.',
      ],
      [
        'Fees',
        `Sample rates: ${money(pricingRules.deliveryFee)} delivery below ${money(pricingRules.freeDeliveryThreshold)}, free above, plus ${money(pricingRules.handlingFee)} handling and packaging. A minimum order may apply in some areas.`,
      ],
      [
        'Still to confirm',
        'Service areas, fees, cut-off times, capacity and delivery promises will be confirmed before launch.',
      ],
    ],
  },
  returns: {
    title: 'Quality & returns',
    sections: [
      [
        'Our promise',
        'If something is missing, damaged or not up to standard, tell us and we will make it right.',
      ],
      [
        'How to report',
        'Raise a support request from your account with the order number, the item and, if possible, a photo, within a defined window after delivery.',
      ],
      ['Still to confirm', 'Replacement, refund and eligibility terms require approval before launch.'],
    ],
  },
  privacy: {
    title: 'Privacy notice',
    sections: [
      [
        'In this preview',
        'Your basket, saved picks, account details and sample orders are stored only in this browser. Do not enter real passwords or payment details.',
      ],
      [
        'Visitor counts',
        'To see how the site is used, we count visits ourselves. We record the pages you open and for how long, searches, PIN code checks, basket and order steps, the site that linked you here, your approximate location (country, state and city, as reported by our hosting provider), and your device, browser, screen size and language. We use no advertising trackers and do not store your IP address, name, email, phone number or address with these counts.',
      ],
      [
        'Your visitor code',
        'Your browser keeps a random code so we count you once rather than every time you return. It is used only on this site and is not linked to your account. If your browser sends Do Not Track or Global Privacy Control, no code is kept. Counts are deleted after 400 days, and you can opt out below.',
      ],
      [
        'When FARMORA launches',
        'A full privacy notice will describe what personal data is collected, why, how long it is kept, who processes it and your rights under Indian law, including how to request deletion.',
      ],
    ],
  },
  terms: {
    title: 'Terms of use',
    sections: [
      [
        'Preview store',
        'This site shows illustrative listings and sample prices. Placing an order here does not create a real purchase or delivery booking.',
      ],
      ['Before launch', 'Final terms of sale will be published after legal review.'],
    ],
  },
};

export default function PolicyPage() {
  const { which = '' } = useParams();
  const p = POLICIES[which];
  if (!p) return <NotFoundPage />;
  return (
    <div className="container-page max-w-3xl py-8 md:py-12">
      <Seo title={p.title} />
      <Breadcrumbs items={[{ label: 'Help centre', to: '/support' }, { label: p.title }]} />
      <PageHeader eyebrow="FARMORA information" title={`${p.title}.`} />
      <div className="space-y-8">
        {p.sections.map(([h, t]) => (
          <section key={h}>
            <h2 className="display text-2xl">{h}</h2>
            <p className="mt-2 text-lg leading-relaxed text-[#4e5f52]">{t}</p>
            {h === 'Your visitor code' && <AnalyticsChoice />}
          </section>
        ))}
      </div>
      <Notice tone="warn" className="mt-10">
        Draft content. Obtain legal review and confirm actual operating details before launch.
      </Notice>
    </div>
  );
}
