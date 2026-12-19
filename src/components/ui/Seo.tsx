import { useEffect } from 'react';
import { useLocation } from 'react-router';

const SITE = (import.meta.env.VITE_SITE_URL ?? 'https://farmora-neon.vercel.app').replace(/\/$/, '');
const DEFAULT_DESCRIPTION =
  'FARMORA by Ambika Farm brings seasonal fruits and vegetables from our own farms to homes in Jabalpur. Shop fresh produce, build a Daily Basket and explore where your food grows.';

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.content = content;
}

/** Updates title, description, canonical and social tags for the current route. */
export function Seo({
  title,
  description = DEFAULT_DESCRIPTION,
  image,
  noindex,
}: {
  title?: string;
  description?: string;
  image?: string;
  noindex?: boolean;
}) {
  const { pathname } = useLocation();
  useEffect(() => {
    const full = title ? `${title} | FARMORA` : 'FARMORA — From Farms to Your Home';
    document.title = full;
    const url = `${SITE}${pathname}`;
    setMeta('name', 'description', description);
    setMeta('property', 'og:title', full);
    setMeta('property', 'og:description', description);
    setMeta('property', 'og:url', url);
    setMeta('property', 'og:image', image ?? `${SITE}/og-image.png`);
    setMeta('name', 'twitter:title', full);
    setMeta('name', 'twitter:description', description);
    setMeta('name', 'robots', noindex ? 'noindex, nofollow' : 'index, follow');
    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.rel = 'canonical';
      document.head.appendChild(link);
    }
    link.href = url;
  }, [title, description, image, noindex, pathname]);
  return null;
}
