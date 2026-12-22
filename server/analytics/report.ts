import {
  FILTERS,
  type Filters,
  type LiveReport,
  type Row,
  type Totals,
  type TrafficReport,
} from '../../src/features/analytics/types.js';
import { ensureSchema, TABLE, type Db } from './db.js';

const TZ = 'Asia/Kolkata';
const LIST = 50;
/** Actions that make a visit count as engaged, whatever its length. */
const KEY_EVENTS = `('add_to_cart','begin_checkout','order','sign_up','whatsapp','newsletter')`;

const midnight = (daysAgo: string) =>
  `(date_trunc('day', now() at time zone '${TZ}') - make_interval(days => ${daysAgo})) at time zone '${TZ}'`;

const num = (v: unknown) => Number(v ?? 0);

/** Reads filters from the query string; only known column names ever reach the SQL. */
export function readFilters(params: URLSearchParams): Filters {
  const out: Filters = {};
  for (const f of FILTERS) {
    const v = params.get(f);
    if (v) out[f] = v.slice(0, 120);
  }
  return out;
}

export async function report(db: Db, daysAsked: number, filters: Filters): Promise<TrafficReport> {
  await ensureSchema(db);
  const days = Math.max(1, Math.min(Math.floor(daysAsked) || 30, 365));
  const back = days - 1;

  const args: unknown[] = [];
  const where = FILTERS.filter((f) => filters[f])
    .map((f) => {
      args.push(filters[f]);
      return filters[f] === 'Unknown'
        ? `($${args.length}::text is not null and ${f} is null)`
        : `${f} = $${args.length}`;
    })
    .map((c) => ` and ${c}`)
    .join('');
  const now = `(select * from ${TABLE} where at >= ${midnight(String(back))}${where})`;
  // The same number of days before, cut off at the same time of day so a part-day compares fairly.
  const before = `(select * from ${TABLE} where at >= ${midnight(String(back + days))} and at < now() - make_interval(days => ${days})${where})`;

  const q = async <T>(sql: string) => (await db.query<T>(sql, args)).rows;

  const totals = async (set: string): Promise<Totals> => {
    const [r] = await q<Record<string, unknown>>(`
      with e as ${set},
      s as (
        select session, count(*) filter (where kind = 'page') as views,
          coalesce(sum(value) filter (where kind = 'engage'), 0) as ms,
          bool_or(kind in ${KEY_EVENTS}) as acted
        from e group by session)
      select
        (select count(distinct visitor) from e) as visitors,
        (select count(distinct visitor) from e where is_new) as fresh,
        (select count(distinct visitor) from e where visitor like 'b%'
          and visitor not in (select visitor from e where is_new)) as known,
        (select count(*) from s) as sessions,
        (select count(*) from s where views >= 2 or ms >= 10000 or acted) as engaged,
        (select coalesce(sum(views), 0) from s) as views,
        (select coalesce(avg(ms), 0) / 1000 from s) as seconds,
        (select count(*) from e where kind = 'order') as orders,
        (select coalesce(sum(value), 0) from e where kind = 'order') as revenue`);
    return {
      visitors: num(r!.visitors),
      newVisitors: num(r!.fresh),
      returningVisitors: num(r!.known),
      sessions: num(r!.sessions),
      engagedSessions: num(r!.engaged),
      views: num(r!.views),
      secondsPerSession: Math.round(num(r!.seconds)),
      orders: num(r!.orders),
      revenue: num(r!.revenue),
    };
  };

  const top = async (expr: string, extra = ''): Promise<Row[]> =>
    (
      await q<Record<string, unknown>>(`
        select ${expr} as name, count(distinct visitor) as visitors, count(*) filter (where kind = 'page') as views
        from ${now} e where true ${extra} group by 1 order by 2 desc, 3 desc, 1 limit ${LIST}`)
    ).map((r) => ({ name: String(r.name), visitors: num(r.visitors), views: num(r.views) }));

  const edge = async (dir: 'asc' | 'desc'): Promise<Row[]> =>
    (
      await q<Record<string, unknown>>(`
        select path as name, count(distinct visitor) as visitors, count(*) as views from (
          select distinct on (session) session, visitor, path from ${now} e where kind = 'page'
          order by session, at ${dir}, id ${dir}) x
        group by 1 order by 3 desc, 1 limit ${LIST}`)
    ).map((r) => ({ name: String(r.name), visitors: num(r.visitors), views: num(r.views) }));

  const place = (...cols: string[]) => cols.map((c) => `coalesce(${c}, '')`).join(` || '|' || `);

  const [
    current,
    previous,
    active,
    series,
    funnel,
    channels,
    sources,
    campaigns,
    countries,
    regions,
    cities,
    devices,
    browsers,
    systems,
    screens,
    languages,
    siteLanguages,
    pages,
    landingPages,
    exitPages,
    brokenPages,
    products,
    searches,
    pins,
    hours,
    retention,
    actions,
    vitals,
    errors,
    range,
  ] = await Promise.all([
    totals(now),
    totals(before),
    q<Record<string, unknown>>(`
      select count(distinct visitor) filter (where at >= ${midnight('0')}) as day,
        count(distinct visitor) filter (where at >= ${midnight('6')}) as week,
        count(distinct visitor) filter (where at >= ${midnight('29')}) as month,
        count(distinct visitor) as all, min(at) as since
      from ${TABLE} where true${where}`),
    q<Record<string, unknown>>(`
      with d as (select generate_series(0, ${back}) as n),
      e as (select *, (at at time zone '${TZ}')::date as day from ${now} x)
      select to_char(((now() at time zone '${TZ}')::date - d.n), 'YYYY-MM-DD') as date,
        count(distinct visitor) as visitors, count(distinct visitor) filter (where is_new) as fresh,
        count(distinct session) as sessions, count(*) filter (where kind = 'page') as views
      from d left join e on e.day = (now() at time zone '${TZ}')::date - d.n
      group by d.n order by d.n desc`),
    q<Record<string, unknown>>(`
      with v as (select visitor,
          bool_or(path like '/product/%' or kind in ('quick_view','add_to_cart')) as looked,
          bool_or(kind = 'add_to_cart') as added,
          bool_or(kind = 'begin_checkout') as checkout, bool_or(kind = 'order') as ordered
        from ${now} e group by visitor)
      select count(*) as visited, count(*) filter (where looked) as looked, count(*) filter (where added) as added,
        count(*) filter (where checkout) as checkout, count(*) filter (where ordered) as ordered from v`),
    top('channel'),
    top('source'),
    top('campaign', 'and campaign is not null'),
    top(`coalesce(country, 'Unknown')`),
    top(place('country', 'region'), 'and region is not null'),
    top(place('country', 'region', 'city'), 'and city is not null'),
    top('device'),
    top('browser'),
    top('os'),
    top(`coalesce(screen, 'Unknown')`),
    top(`coalesce(language, 'Unknown')`),
    top(`coalesce(site_language, 'Unknown')`),
    q<Record<string, unknown>>(`
      select path as name, count(distinct visitor) filter (where kind = 'page') as visitors,
        count(*) filter (where kind = 'page') as views,
        coalesce(sum(value) filter (where kind = 'engage'), 0) / 1000
          / greatest(count(*) filter (where kind = 'page'), 1) as seconds,
        (select avg(deepest) from (select max((x.props->>'scroll')::int) as deepest from ${now} x
          where x.kind = 'engage' and x.path = e.path group by x.session) d) as scroll
      from ${now} e where kind in ('page', 'engage') group by e.path
      having count(*) filter (where kind = 'page') > 0 order by 3 desc, 1 limit ${LIST}`),
    edge('asc'),
    edge('desc'),
    q<Record<string, unknown>>(`
      select path as name, count(distinct visitor) as visitors, count(*) as views
      from ${now} e where kind = 'not_found' group by 1 order by 3 desc, 1 limit ${LIST}`),
    q<Record<string, unknown>>(`
      with p as (select visitor, kind, value,
          case when kind = 'page' then substring(path from '^/product/(.+)$') else label end as slug
        from ${now} e where (kind = 'page' and path like '/product/%') or kind in ('quick_view','add_to_cart','order_item'))
      select slug, count(distinct visitor) filter (where kind in ('page','quick_view')) as viewers,
        count(distinct visitor) filter (where kind = 'add_to_cart') as adders,
        coalesce(sum(value) filter (where kind = 'order_item'), 0) as ordered
      from p group by 1 order by 2 desc, 3 desc, 1 limit ${LIST}`),
    q<Record<string, unknown>>(`
      select label as term, count(*) as searches, (array_agg(value order by at desc))[1] as results
      from ${now} e where kind = 'search' group by 1 order by 2 desc, 1 limit ${LIST}`),
    q<Record<string, unknown>>(`
      select label as pin, count(distinct visitor) as visitors, (array_agg(value order by at desc))[1] as served
      from ${now} e where kind = 'pin_check' group by 1 order by 2 desc, 1 limit ${LIST}`),
    q<Record<string, unknown>>(`
      select extract(isodow from at at time zone '${TZ}') as weekday, extract(hour from at at time zone '${TZ}') as hour,
        count(distinct session) as sessions
      from ${now} e group by 1, 2`),
    q<Record<string, unknown>>(`
      with seen as (select distinct visitor, date_trunc('week', at at time zone '${TZ}')::date as week
          from ${TABLE} where visitor like 'b%'${where}),
      first as (select visitor, min(week) as week from seen group by visitor)
      select to_char(f.week, 'YYYY-MM-DD') as week, (s.week - f.week) / 7 as n, count(*) as people
      from first f join seen s using (visitor)
      where f.week >= (date_trunc('week', now() at time zone '${TZ}')::date - 49)
      group by 1, 2 order by 1, 2`),
    q<Record<string, unknown>>(`
      select kind, count(distinct visitor) as visitors, count(*) as times from ${now} e
      where kind in ('add_to_cart','remove_from_cart','begin_checkout','order','whatsapp','sign_up','login','newsletter','install','pin_check','search','quick_view','not_found')
      group by 1 order by 2 desc, 1`),
    q<Record<string, unknown>>(`
      select label as name, percentile_cont(0.75) within group (order by value) as p75, count(*) as samples
      from ${now} e where kind = 'vital' and value is not null group by 1 order by 1`),
    q<Record<string, unknown>>(`
      select label as message, count(*) as times, count(distinct visitor) as visitors, max(at) as last
      from ${now} e where kind = 'error' group by 1 order by 2 desc limit 20`),
    db
      .query<Record<string, unknown>>(
        `select ${midnight(String(back))} as "from", now() as "to",
          to_char(date_trunc('week', now() at time zone '${TZ}'), 'YYYY-MM-DD') as week`,
      )
      .then((r) => r.rows),
  ]);

  const iso = (v: unknown) => new Date(v as string | Date).toISOString();
  const f = funnel[0]!;
  const a = active[0]!;

  const cohorts = new Map<string, number[]>();
  for (const r of retention) {
    const week = String(r.week);
    if (!cohorts.has(week)) cohorts.set(week, []);
    cohorts.get(week)![num(r.n)] = num(r.people);
  }
  return {
    days,
    from: iso(range[0]!.from),
    to: iso(range[0]!.to),
    totals: current,
    previous,
    active: {
      day: num(a.day),
      week: num(a.week),
      month: num(a.month),
      all: num(a.all),
      since: a.since ? iso(a.since) : null,
    },
    series: series.map((r) => ({
      date: String(r.date),
      visitors: num(r.visitors),
      newVisitors: num(r.fresh),
      sessions: num(r.sessions),
      views: num(r.views),
    })),
    funnel: [
      { step: 'Visited the site', visitors: num(f.visited) },
      { step: 'Looked at a product', visitors: num(f.looked) },
      { step: 'Added to basket', visitors: num(f.added) },
      { step: 'Started checkout', visitors: num(f.checkout) },
      { step: 'Placed an order', visitors: num(f.ordered) },
    ],
    channels,
    sources,
    campaigns,
    countries,
    regions,
    cities,
    devices,
    browsers,
    systems,
    screens,
    languages,
    siteLanguages,
    pages: pages.map((r) => ({
      name: String(r.name),
      visitors: num(r.visitors),
      views: num(r.views),
      seconds: Math.round(num(r.seconds)),
      scroll: r.scroll === null ? null : Math.round(num(r.scroll)),
    })),
    landingPages,
    exitPages,
    brokenPages: brokenPages.map((r) => ({
      name: String(r.name),
      visitors: num(r.visitors),
      views: num(r.views),
    })),
    products: products.map((r) => ({
      slug: String(r.slug),
      viewers: num(r.viewers),
      adders: num(r.adders),
      ordered: num(r.ordered),
    })),
    searches: searches.map((r) => ({
      term: String(r.term),
      searches: num(r.searches),
      results: r.results === null ? null : num(r.results),
    })),
    pins: pins.map((r) => ({ pin: String(r.pin), visitors: num(r.visitors), served: num(r.served) > 0 })),
    hours: hours.map((r) => ({ weekday: num(r.weekday), hour: num(r.hour), sessions: num(r.sessions) })),
    retention: [...cohorts].map(([week, kept]) => {
      const weeks =
        Math.round((Date.parse(String(range[0]!.week)) - Date.parse(week)) / (7 * 86_400_000)) + 1;
      return { week, size: kept[0] ?? 0, kept: Array.from({ length: weeks }, (_, i) => kept[i] ?? 0) };
    }),
    actions: actions.map((r) => ({ kind: String(r.kind), visitors: num(r.visitors), times: num(r.times) })),
    vitals: vitals.map((r) => ({ name: String(r.name), p75: num(r.p75), samples: num(r.samples) })),
    errors: errors.map((r) => ({
      message: String(r.message),
      times: num(r.times),
      visitors: num(r.visitors),
      lastAt: iso(r.last),
    })),
  };
}

/** Who is on the site right now: anyone seen in the last five minutes. */
export async function live(db: Db): Promise<LiveReport> {
  await ensureSchema(db);
  const recent = `select distinct on (visitor) visitor, path, country, region, city from ${TABLE}
    where at >= now() - interval '5 minutes' order by visitor, at desc, id desc`;
  const group = async (expr: string, extra = ''): Promise<Row[]> =>
    (
      await db.query<Record<string, unknown>>(
        `select ${expr} as name, count(*) as n from (${recent}) r ${extra} group by 1 order by 2 desc, 1 limit 8`,
      )
    ).rows.map((r) => ({ name: String(r.name), visitors: num(r.n), views: num(r.n) }));
  const [total, pages, cities] = await Promise.all([
    db.query<Record<string, unknown>>(`select count(*) as n from (${recent}) r`),
    group('path'),
    group(
      `coalesce(country,'') || '|' || coalesce(region,'') || '|' || coalesce(city,'')`,
      'where city is not null',
    ),
  ]);
  return { visitors: num(total.rows[0]!.n), pages, cities };
}

export async function clear(db: Db): Promise<number> {
  await ensureSchema(db);
  const { rows } = await db.query<{ n: unknown }>(
    `with gone as (delete from ${TABLE} returning 1) select count(*) as n from gone`,
  );
  return num(rows[0]!.n);
}
