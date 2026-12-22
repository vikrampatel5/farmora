import { useDeferredValue, useEffect, useId, useState, type KeyboardEvent } from 'react';
import { useNavigate } from 'react-router';
import { useUi } from '@/app/UiContext';
import { Dialog } from '@/components/ui/Dialog';
import { Icon } from '@/components/ui/Icon';
import { Img } from '@/components/ui/Img';
import { Spinner } from '@/components/ui/Spinner';
import { productName, useCategoryLabel, useT } from '@/i18n';
import { trackSearch } from '@/lib/analytics';
import { money } from '@/lib/format';
import { useVoiceSearch } from '@/lib/useVoiceSearch';
import { useCategories, useSuggestions } from './hooks';

/** Site-wide search with keyboard-navigable suggestions (ARIA combobox pattern). */
export function SearchDialog() {
  const { panel, close } = useUi();
  const [q, setQ] = useState('');
  const deferred = useDeferredValue(q);
  const { data = [], isFetching } = useSuggestions(deferred);
  const { data: categories = [] } = useCategories();
  const [active, setActive] = useState(-1);
  const navigate = useNavigate();
  const listId = useId();
  const open = panel === 'search';
  const { t, lang } = useT();
  const catLabel = useCategoryLabel();
  const voice = useVoiceSearch(lang === 'hi' ? 'hi-IN' : 'en-IN', setQ);

  const [prev, setPrev] = useState({ open, deferred });
  if (prev.open !== open || prev.deferred !== deferred) {
    setPrev({ open, deferred });
    if (!open) setQ('');
    setActive(-1);
  }

  // A search that finds nothing is worth knowing about even if the person never presses Enter.
  const nothing = open && !isFetching && data.length === 0 ? deferred.trim() : '';
  useEffect(() => {
    if (!nothing) return;
    const id = setTimeout(() => trackSearch(nothing, 0), 1_200);
    return () => clearTimeout(id);
  }, [nothing]);

  const goProduct = (slug: string) => {
    trackSearch(q, data.length);
    go(`/product/${slug}`);
  };
  const go = (path: string) => {
    close();
    navigate(path);
  };
  const submit = () => {
    const pick = data[active];
    if (pick) goProduct(pick.slug);
    else if (q.trim()) go(`/shop?q=${encodeURIComponent(q.trim())}`);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i) => Math.min(data.length - 1, i + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i) => Math.max(-1, i - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      submit();
    }
  };

  return (
    <Dialog open={open} onClose={close} title="Search the harvest" className="sm:mt-[12vh] sm:mb-auto">
      <div className="relative">
        <Icon
          name="search"
          size={20}
          className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-leaf-700"
        />
        <input
          autoFocus
          role="combobox"
          aria-expanded={data.length > 0}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={active >= 0 ? `${listId}-${active}` : undefined}
          aria-label={t('nav.search')}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={onKey}
          placeholder={lang === 'hi' ? 'टमाटर, पालक, फल…' : 'Tomatoes, spinach, tamatar…'}
          className="h-13 w-full rounded-2xl border border-line bg-white pr-20 pl-11 text-base focus:border-leaf focus:ring-3 focus:ring-leaf/25 focus:outline-none"
        />
        <span className="absolute top-1/2 right-2 flex -translate-y-1/2 items-center gap-1.5 text-leaf-700">
          {isFetching && <Spinner />}
          {voice.supported && (
            <button
              type="button"
              onClick={voice.listening ? voice.stop : voice.start}
              aria-pressed={voice.listening}
              aria-label={t('voice.start')}
              className={`grid size-10 place-items-center rounded-full transition ${voice.listening ? 'animate-pulse bg-gold text-forest-900' : 'bg-cream text-forest hover:bg-sage'}`}
            >
              <Icon name="mic" size={18} />
            </button>
          )}
        </span>
      </div>
      {voice.listening && (
        <p role="status" className="mt-2 text-sm font-semibold text-leaf-700">
          {t('voice.listening')}
        </p>
      )}
      <ul id={listId} role="listbox" aria-label="Suggestions" className="mt-3">
        {data.map((s, i) => (
          <li
            key={s.productId}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseEnter={() => setActive(i)}
            onClick={() => goProduct(s.slug)}
            className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 ${i === active ? 'bg-sage' : ''}`}
          >
            <Img
              src={s.image}
              alt=""
              maxWidth={320}
              sizes="44px"
              className="size-11 rounded-lg object-cover"
            />
            <span className="flex-1">
              <span className="block font-semibold text-forest">
                {productName(s, lang)}
                {s.localName && (
                  <span className="ml-1.5 text-sm font-normal text-leaf-700">
                    {lang === 'hi' ? s.name : s.localName}
                  </span>
                )}
              </span>
              <span className="text-sm text-muted">{s.categoryName}</span>
            </span>
            <span className="text-sm font-semibold text-forest">from {money(s.fromPrice)}</span>
          </li>
        ))}
      </ul>
      {deferred && !isFetching && data.length === 0 && (
        <p className="py-6 text-center text-muted">No produce matches “{deferred}”. Try another word.</p>
      )}
      {!q && (
        <div className="mt-2">
          <p className="text-xs font-bold tracking-[0.14em] text-leaf-700 uppercase">Browse by category</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {categories.map((c) => (
              <button
                key={c.slug}
                type="button"
                onClick={() => go(`/shop/${c.slug}`)}
                className="rounded-full border border-line px-3.5 py-2 text-sm font-semibold text-forest hover:border-leaf hover:bg-sage"
              >
                {catLabel(c.slug, c.name)}
              </button>
            ))}
          </div>
        </div>
      )}
      {q.trim() && (
        <button type="button" onClick={submit} className="link-underline mt-4">
          See all results for “{q.trim()}”
        </button>
      )}
    </Dialog>
  );
}
