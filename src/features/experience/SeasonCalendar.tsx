import { clsx } from 'clsx';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { SectionHead } from '@/components/content/SectionHead';
import { Icon } from '@/components/ui/Icon';
import { seasonCalendar } from '@/data/experience';
import { useProducts } from '@/features/catalog/hooks';
import { useT } from '@/i18n';
import { istDate } from '@/lib/dates';

const monthName = (m: number, lang: 'en' | 'hi', style: 'short' | 'long') =>
  new Date(Date.UTC(2026, m - 1, 15)).toLocaleDateString(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    month: style,
    timeZone: 'UTC',
  });

/** Twelve months of typical Jabalpur produce; crops we sell link to the shop. */
export function SeasonCalendar({ headingLevel = 'h2' }: { headingLevel?: 'h1' | 'h2' }) {
  const { t, lang } = useT();
  const current = Number(istDate(new Date()).slice(5, 7));
  const [month, setMonth] = useState(current);
  const { data } = useProducts({ size: 100 });
  const entry = seasonCalendar.find((m) => m.month === month)!;
  const tabs = useRef<HTMLDivElement>(null);

  // On phones the months scroll sideways: start with the current month in view.
  useEffect(() => {
    const row = tabs.current;
    const tab = row?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (row && tab && row.scrollWidth > row.clientWidth)
      row.scrollLeft = tab.offsetLeft - row.offsetLeft - 16;
  }, []);

  return (
    <section aria-labelledby="season-title">
      <SectionHead
        id="season-title"
        as={headingLevel}
        eyebrow={t('season.eyebrow')}
        title={t('season.title')}
        intro={t('season.intro')}
      />
      <div
        ref={tabs}
        role="tablist"
        aria-label={t('season.eyebrow')}
        className="scrollbar-none -mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-12 sm:px-0"
      >
        {seasonCalendar.map((m) => {
          const selected = m.month === month;
          return (
            <button
              key={m.month}
              type="button"
              role="tab"
              id={`season-tab-${m.month}`}
              aria-selected={selected}
              aria-controls="season-panel"
              tabIndex={selected ? 0 : -1}
              onClick={() => setMonth(m.month)}
              onKeyDown={(e) => {
                if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
                e.preventDefault();
                const next = ((m.month - 1 + (e.key === 'ArrowRight' ? 1 : 11)) % 12) + 1;
                setMonth(next);
                document.getElementById(`season-tab-${next}`)?.focus();
              }}
              className={clsx(
                'relative flex min-w-14 shrink-0 flex-col items-center rounded-2xl border px-2 py-2.5 text-sm font-semibold transition',
                selected
                  ? 'border-forest bg-forest text-white'
                  : 'border-line bg-white text-forest hover:border-leaf',
              )}
            >
              {monthName(m.month, lang, 'short')}
              {m.month === current && (
                <span
                  className={clsx(
                    'mt-1 rounded-full px-1.5 text-[0.6rem] font-bold tracking-wide uppercase',
                    selected ? 'bg-gold text-forest-900' : 'bg-sage text-forest',
                  )}
                >
                  {t('season.now')}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <div
        id="season-panel"
        role="tabpanel"
        aria-labelledby={`season-tab-${month}`}
        className="mt-5 rounded-3xl border border-line bg-white p-5 sm:p-7"
      >
        <p className="font-display text-2xl text-forest">{monthName(month, lang, 'long')}</p>
        <ul key={month} className="mt-4 flex flex-wrap gap-2.5">
          {entry.crops.map((c, i) => {
            const product = c.productId ? data?.items.find((p) => p.id === c.productId) : undefined;
            const label = (
              <>
                <span>{lang === 'hi' ? c.hi : c.en}</span>
                <span className="text-xs font-normal opacity-75" lang={lang === 'hi' ? 'en' : 'hi'}>
                  {lang === 'hi' ? c.en : c.hi}
                </span>
              </>
            );
            return (
              <li key={c.en} className="animate-fade-up" style={{ animationDelay: `${i * 40}ms` }}>
                {product ? (
                  <Link
                    to={`/product/${product.slug}`}
                    className="inline-flex items-center gap-2 rounded-full border border-leaf bg-sage px-3.5 py-2 text-sm font-semibold text-forest transition hover:bg-forest hover:text-white"
                  >
                    {label}
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-white/80 px-1.5 text-[0.65rem] font-bold text-forest">
                      <Icon name="basket" size={11} /> {t('season.inShop')}
                    </span>
                  </Link>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full border border-line bg-cream px-3.5 py-2 text-sm font-semibold text-forest">
                    {label}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-5 flex items-start gap-2 text-xs text-muted">
          <Icon name="info" size={14} className="mt-px shrink-0" /> {t('season.note')}
        </p>
      </div>
    </section>
  );
}
