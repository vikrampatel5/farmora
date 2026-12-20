import { useCallback, useEffect } from 'react';
import { useLocalPreference } from '@/lib/useLocalPreference';
import { en, hi, type MessageKey } from './messages';

export type Lang = 'en' | 'hi';
export type { MessageKey };

const dictionaries = { en, hi } as const;

export function translate(lang: Lang, key: MessageKey, vars?: Record<string, string | number>) {
  const text: string = dictionaries[lang][key] ?? en[key];
  return vars ? text.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m)) : text;
}

export function useLang() {
  return useLocalPreference<Lang>('farmora:lang', 'en');
}

/** Returns `t(key, vars)` for the chosen language plus the language itself. */
export function useT() {
  const [lang] = useLang();
  const t = useCallback(
    (key: MessageKey, vars?: Record<string, string | number>) => translate(lang, key, vars),
    [lang],
  );
  return { t, lang };
}

/** Keeps <html lang> in step with the chosen language for screen readers and fonts. */
export function useDocumentLang() {
  const [lang] = useLang();
  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi' : 'en-IN';
  }, [lang]);
}

/** Product name in the chosen language, falling back to English. */
export function productName(p: { name: string; localName?: string }, lang: Lang) {
  return lang === 'hi' && p.localName ? p.localName : p.name;
}

/** Category label in the chosen language; slugs without a translation keep the catalogue's name. */
export function useCategoryLabel() {
  const { lang } = useT();
  return (slug: string, fallback: string) => {
    const key = `cat.${slug}` as MessageKey;
    return lang === 'hi' && key in hi ? hi[key] : fallback;
  };
}
