import type { Row, TrafficReport } from './types';

/** ISO 3166-2 codes for India's states, including the older forms some location providers still use. */
const INDIA: Record<string, string> = {
  AN: 'Andaman & Nicobar',
  AP: 'Andhra Pradesh',
  AR: 'Arunachal Pradesh',
  AS: 'Assam',
  BR: 'Bihar',
  CG: 'Chhattisgarh',
  CT: 'Chhattisgarh',
  CH: 'Chandigarh',
  DH: 'Dadra & Nagar Haveli and Daman & Diu',
  DL: 'Delhi',
  GA: 'Goa',
  GJ: 'Gujarat',
  HP: 'Himachal Pradesh',
  HR: 'Haryana',
  JH: 'Jharkhand',
  JK: 'Jammu & Kashmir',
  KA: 'Karnataka',
  KL: 'Kerala',
  LA: 'Ladakh',
  LD: 'Lakshadweep',
  MH: 'Maharashtra',
  ML: 'Meghalaya',
  MN: 'Manipur',
  MP: 'Madhya Pradesh',
  MZ: 'Mizoram',
  NL: 'Nagaland',
  OD: 'Odisha',
  OR: 'Odisha',
  PB: 'Punjab',
  PY: 'Puducherry',
  RJ: 'Rajasthan',
  SK: 'Sikkim',
  TG: 'Telangana',
  TS: 'Telangana',
  TN: 'Tamil Nadu',
  TR: 'Tripura',
  UK: 'Uttarakhand',
  UT: 'Uttarakhand',
  UP: 'Uttar Pradesh',
  WB: 'West Bengal',
};

const display = (type: 'region' | 'language', code: string) => {
  try {
    return new Intl.DisplayNames(['en-IN'], { type }).of(code) ?? code;
  } catch {
    return code;
  }
};

export const countryName = (code: string) => (/^[A-Z]{2}$/.test(code) ? display('region', code) : code);
const stateName = (country: string, code: string) => (country === 'IN' ? (INDIA[code] ?? code) : code);
export const regionName = (key: string) => {
  const [country = '', region = ''] = key.split('|');
  return country === 'IN' ? stateName(country, region) : `${region}, ${countryName(country)}`;
};
export const cityName = (key: string) => {
  const [country = '', region = '', city = ''] = key.split('|');
  return [city, country === 'IN' ? stateName(country, region) : countryName(country)]
    .filter(Boolean)
    .join(', ');
};
export const languageName = (code: string) => (code === 'Unknown' ? code : display('language', code));
export const siteLanguageName = (code: string) => ({ en: 'English', hi: 'Hindi' })[code] ?? code;

const PAGES: Record<string, string> = {
  '/': 'Home',
  '/shop': 'Shop',
  '/checkout': 'Checkout',
  '/daily-basket': 'Daily Basket',
  '/login': 'Sign in',
  '/register': 'Create account',
  '/account': 'My account',
  '/account/orders/:id': 'Order details',
};
const sentence = (slug: string) => slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());
export const productLabel = sentence;
export const pageName = (path: string) => {
  if (PAGES[path]) return PAGES[path];
  const [, section = '', rest] = path.split('/');
  return rest ? `${sentence(section)}: ${sentence(rest)}` : sentence(section);
};

export const actionName = (kind: string) =>
  ({
    add_to_cart: 'Added to basket',
    remove_from_cart: 'Removed from basket',
    begin_checkout: 'Started checkout',
    order: 'Placed an order',
    whatsapp: 'Sent basket on WhatsApp',
    sign_up: 'Created an account',
    login: 'Signed in',
    newsletter: 'Joined the newsletter',
    install: 'Installed the app',
    pin_check: 'Checked a PIN code',
    search: 'Searched',
    quick_view: 'Opened quick view',
    not_found: 'Hit a missing page',
  })[kind] ?? kind;

/** Google's published limits for good and poor at the 75th percentile. */
export const VITALS: Record<
  string,
  { name: string; good: number; poor: number; show: (v: number) => string }
> = {
  LCP: { name: 'Main content appears', good: 2500, poor: 4000, show: (v) => `${(v / 1000).toFixed(1)} s` },
  INP: { name: 'Response to a tap', good: 200, poor: 500, show: (v) => `${Math.round(v)} ms` },
  CLS: { name: 'Layout shift', good: 0.1, poor: 0.25, show: (v) => v.toFixed(2) },
};

export const count = (n: number) =>
  n >= 100_000
    ? new Intl.NumberFormat('en-IN', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
    : n.toLocaleString('en-IN');
export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);
export const duration = (s: number) => (s < 60 ? `${s}s` : `${Math.floor(s / 60)}m ${s % 60}s`);

/** The whole report as one spreadsheet-friendly file: a section column, then name and numbers. */
export function toCsv(r: TrafficReport): string {
  const out: (string | number)[][] = [['Section', 'Name', 'Visitors', 'Page views', 'Other']];
  const rows = (section: string, list: Row[], label: (n: string) => string = (n) => n) =>
    list.forEach((x) => out.push([section, label(x.name), x.visitors, x.views, '']));
  r.series.forEach((d) => out.push(['Day', d.date, d.visitors, d.views, `${d.newVisitors} new`]));
  r.funnel.forEach((f) => out.push(['Shopping steps', f.step, f.visitors, '', '']));
  rows('Channel', r.channels);
  rows('Source', r.sources);
  rows('Campaign', r.campaigns);
  rows('Country', r.countries, countryName);
  rows('State', r.regions, regionName);
  rows('City', r.cities, cityName);
  rows('Device', r.devices);
  rows('Browser', r.browsers);
  rows('System', r.systems);
  rows('Screen', r.screens);
  rows('Device language', r.languages, languageName);
  r.pages.forEach((p) => out.push(['Page', p.name, p.visitors, p.views, `${p.seconds}s average`]));
  rows('First page', r.landingPages);
  rows('Last page', r.exitPages);
  r.products.forEach((p) =>
    out.push(['Product', p.slug, p.viewers, '', `${p.adders} added, ${p.ordered} ordered`]),
  );
  r.searches.forEach((s) =>
    out.push(['Search', s.term, '', '', `${s.searches} searches, ${s.results} results`]),
  );
  r.pins.forEach((p) =>
    out.push(['PIN code', p.pin, p.visitors, '', p.served ? 'delivered' : 'not delivered']),
  );
  const cell = (v: string | number) => {
    // A leading = + - @ would run as a formula when the file opens in a spreadsheet.
    const s = typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  return out.map((line) => line.map(cell).join(',')).join('\n');
}
