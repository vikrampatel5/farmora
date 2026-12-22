/** The traffic report, as /api/analytics/report returns it. Shared by the server and the dashboard. */
export interface Totals {
  visitors: number;
  newVisitors: number;
  returningVisitors: number;
  sessions: number;
  engagedSessions: number;
  views: number;
  /** Average time a visit was actively looked at. */
  secondsPerSession: number;
  orders: number;
  revenue: number;
}

export interface Row {
  name: string;
  visitors: number;
  views: number;
}

export interface PageRow extends Row {
  /** Average active seconds per view. */
  seconds: number;
  /** Average share of the page scrolled, 0–100. */
  scroll: number | null;
}

export const FILTERS = [
  'channel',
  'source',
  'campaign',
  'country',
  'region',
  'city',
  'device',
  'browser',
  'os',
  'language',
] as const;
export type FilterKey = (typeof FILTERS)[number];
export type Filters = Partial<Record<FilterKey, string>>;

export interface TrafficReport {
  days: number;
  from: string;
  to: string;
  totals: Totals;
  previous: Totals;
  /** Different people active today, in 7 and 30 days, and since counting began. Not range-dependent. */
  active: { day: number; week: number; month: number; all: number; since: string | null };
  series: { date: string; visitors: number; newVisitors: number; sessions: number; views: number }[];
  funnel: { step: string; visitors: number }[];
  channels: Row[];
  sources: Row[];
  campaigns: Row[];
  countries: Row[];
  /** name is "country|region". */
  regions: Row[];
  /** name is "country|region|city". */
  cities: Row[];
  devices: Row[];
  browsers: Row[];
  systems: Row[];
  screens: Row[];
  languages: Row[];
  siteLanguages: Row[];
  pages: PageRow[];
  landingPages: Row[];
  exitPages: Row[];
  /** Addresses people tried that do not exist. */
  brokenPages: Row[];
  products: { slug: string; viewers: number; adders: number; ordered: number }[];
  searches: { term: string; searches: number; results: number | null }[];
  pins: { pin: string; visitors: number; served: boolean }[];
  /** weekday 1 = Monday … 7 = Sunday, India time. */
  hours: { weekday: number; hour: number; sessions: number }[];
  retention: { week: string; size: number; kept: number[] }[];
  actions: { kind: string; visitors: number; times: number }[];
  vitals: { name: string; p75: number; samples: number }[];
  errors: { message: string; times: number; visitors: number; lastAt: string }[];
}

export interface LiveReport {
  visitors: number;
  pages: Row[];
  /** name is "country|region|city". */
  cities: Row[];
}
