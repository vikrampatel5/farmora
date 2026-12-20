import { pricingRules } from '@/data/seed';
import { useT } from '@/i18n';
import { money } from '@/lib/format';
import { LanguageToggle } from './LanguageToggle';

export function AnnouncementBar() {
  const { t } = useT();
  return (
    <div className="bg-forest text-[#f7f1e4]">
      <div className="container-page flex h-10 items-center justify-between gap-3 text-xs sm:text-[0.8rem]">
        <span aria-hidden="true" className="hidden w-24 lg:block" />
        <p className="flex min-w-0 items-center gap-2 tracking-[0.06em] lg:justify-center">
          <span className="truncate font-bold text-[#e9c477]">{t('bar.care')}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            ·
          </span>
          <span className="hidden sm:inline">{t('bar.city')}</span>
          <span aria-hidden="true" className="hidden md:inline">
            ·
          </span>
          <span className="hidden md:inline">
            {t('bar.free', { amount: money(pricingRules.freeDeliveryThreshold) })}
          </span>
        </p>
        <LanguageToggle className="h-7 shrink-0 border-white/30 text-[0.78rem] text-cream hover:border-white/70 lg:w-24 lg:justify-center" />
      </div>
    </div>
  );
}
