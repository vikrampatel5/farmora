const WIDTHS = [320, 480, 640, 960, 1280, 1600];

function withWidth(url: string, w: number) {
  if (!url.includes('images.unsplash.com')) return url;
  const u = new URL(url);
  u.searchParams.set('w', String(w));
  return u.toString();
}

/** Responsive src/srcSet for CDN images that support width parameters. */
export function responsiveImage(url: string, maxWidth = 1280) {
  const widths = WIDTHS.filter((w) => w <= maxWidth);
  return {
    src: withWidth(url, Math.min(maxWidth, 800)),
    srcSet: url.includes('images.unsplash.com')
      ? widths.map((w) => `${withWidth(url, w)} ${w}w`).join(', ')
      : undefined,
  };
}
