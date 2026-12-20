import { Breadcrumbs } from '@/components/ui/Breadcrumbs';
import { Seo } from '@/components/ui/Seo';
import { SeasonCalendar } from '@/features/experience/SeasonCalendar';

export default function SeasonsPage() {
  return (
    <div className="container-page py-8 md:py-12">
      <Seo
        title="Seasonal produce calendar for Jabalpur"
        description="Month by month: which vegetables and fruits are in season around Jabalpur, Madhya Pradesh."
      />
      <Breadcrumbs items={[{ label: 'Our farms', to: '/farms' }, { label: 'Seasons' }]} />
      <SeasonCalendar headingLevel="h1" />
    </div>
  );
}
