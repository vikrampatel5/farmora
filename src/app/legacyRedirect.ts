/**
 * The original storefront used hash routes (`/#/product/3`). Rewrite those to
 * the new clean URLs so existing links and bookmarks keep working.
 */
const PRODUCT_SLUGS: Record<string, string> = {
  '1': 'desi-tomatoes',
  '2': 'fresh-potatoes',
  '3': 'red-onions',
  '4': 'tender-spinach',
  '5': 'fresh-carrots',
  '6': 'crisp-cucumbers',
  '7': 'robusta-bananas',
  '8': 'red-apples',
  '9': 'sweet-oranges',
  '10': 'fresh-coriander',
  '11': 'farm-brinjal',
  '12': 'cauliflower',
  '13': 'green-chillies',
  '14': 'pomegranate',
};
const CATEGORY: Record<string, string> = {
  Vegetables: 'vegetables',
  Fruits: 'fruits',
  'Leafy greens': 'leafy-greens',
  'Farm picks': 'farm-picks',
};
const RECIPES: Record<string, string> = {
  salad: 'everyday-crunch-salad',
  soup: 'garden-vegetable-soup',
  fruit: 'seasonal-fruit-bowl',
};

export function legacyHashToPath(hash: string): string | null {
  if (!hash.startsWith('#/')) return null;
  const [head = 'home', arg, ...rest] = hash.slice(2).split('/');
  const a = arg ? decodeURIComponent(arg) : undefined;
  switch (head) {
    case '':
    case 'home':
      return '/';
    case 'shop':
      return a && CATEGORY[a] ? `/shop/${CATEGORY[a]}` : '/shop';
    case 'product':
      return a && PRODUCT_SLUGS[a] ? `/product/${PRODUCT_SLUGS[a]}` : '/shop';
    case 'daily':
      return '/daily-basket';
    case 'recipe':
      return `/recipes/${(a && RECIPES[a]) ?? ''}`.replace(/\/$/, '');
    case 'farm':
      return a ? `/farms/${a}` : '/farms';
    case 'batch':
      return a ? `/harvest/FM-DEMO-${a.padStart(4, '0')}` : '/harvest';
    case 'account':
      return a ? `/account/${a === 'overview' ? '' : a}`.replace(/\/$/, '') : '/account';
    case 'policy':
      return `/policy/${a ?? 'terms'}`;
    case 'collections':
    case 'recipes':
    case 'farms':
    case 'harvest':
    case 'login':
    case 'support':
    case 'checkout':
    case 'wishlist':
      return `/${[head, a, ...rest].filter(Boolean).join('/')}`;
    default:
      return '/';
  }
}
