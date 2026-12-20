import { clsx } from 'clsx';
import { useLang, useT } from '@/i18n';

export function LanguageToggle({ className }: { className?: string }) {
  const [lang, setLang] = useLang();
  const { t } = useT();
  return (
    <button
      type="button"
      onClick={() => setLang(lang === 'hi' ? 'en' : 'hi')}
      aria-label={t('lang.switchLabel')}
      lang={lang === 'hi' ? 'en' : 'hi'}
      className={clsx(
        'inline-flex items-center gap-1.5 rounded-full border px-3 font-semibold transition',
        className,
      )}
    >
      <span aria-hidden="true" className="text-[0.95em]">
        अ/A
      </span>
      {t('lang.switch')}
    </button>
  );
}
