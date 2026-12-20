import { Link } from 'react-router';
import { Icon } from '@/components/ui/Icon';

export function SectionHead({
  eyebrow,
  title,
  intro,
  link,
  id,
  as: Heading = 'h2',
}: {
  id?: string;
  as?: 'h1' | 'h2';
  eyebrow: string;
  title: string;
  intro?: string;
  link?: { to: string; label: string };
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div className="max-w-xl">
        <span className="eyebrow">{eyebrow}</span>
        <Heading id={id} className="display mt-3 text-[2.2rem] leading-[1.05] md:text-5xl">
          {title}
        </Heading>
        {intro && <p className="mt-3 text-muted">{intro}</p>}
      </div>
      {link && (
        <Link
          to={link.to}
          className="link-underline inline-flex items-center gap-1.5 self-start md:self-auto"
        >
          {link.label} <Icon name="arrow" size={16} />
        </Link>
      )}
    </div>
  );
}
