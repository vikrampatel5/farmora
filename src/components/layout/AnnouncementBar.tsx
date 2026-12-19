import { pricingRules } from '@/data/seed';
import { money } from '@/lib/format';

export function AnnouncementBar() {
  return (
    <div className="bg-forest text-[#f7f1e4]">
      <p className="container-page flex h-9 items-center justify-center gap-2 text-center text-xs tracking-[0.08em] sm:text-[0.8rem]">
        <span className="font-bold text-[#e9c477]">FRESHNESS, GROWN WITH CARE</span>
        <span aria-hidden="true" className="hidden sm:inline">
          ·
        </span>
        <span className="hidden sm:inline">Now delivering in Jabalpur</span>
        <span aria-hidden="true" className="hidden md:inline">
          ·
        </span>
        <span className="hidden md:inline">
          Free delivery on baskets above {money(pricingRules.freeDeliveryThreshold)}
        </span>
      </p>
    </div>
  );
}
