import { clsx } from 'clsx';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { TextField } from '@/components/ui/Field';
import { Icon } from '@/components/ui/Icon';
import { Notice } from '@/components/ui/Notice';
import { Seo } from '@/components/ui/Seo';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { excludeByDefault, isOptedOut, setOptedOut } from '@/lib/analytics';
import { formatDateTime } from '@/lib/dates';
import { money } from '@/lib/format';
import { DashboardError, trafficApi } from './api';
import { BusyHours, Card, Funnel, RankedList, Retention, TabbedCard, TrendChart } from './charts';
import {
  actionName,
  cityName,
  count,
  countryName,
  duration,
  languageName,
  pageName,
  percent,
  productLabel,
  regionName,
  siteLanguageName,
  toCsv,
  VITALS,
} from './labels';
import { FILTERS, type FilterKey, type Filters, type Row, type TrafficReport } from './types';

const RANGES = [
  [1, 'Today'],
  [7, '7 days'],
  [30, '30 days'],
  [90, '90 days'],
  [365, '1 year'],
] as const;
const REPORT = ['traffic-report'];

export default function TrafficPage() {
  const [params, setParams] = useSearchParams();
  const days = RANGES.find(([d]) => d === Number(params.get('days')))?.[0] ?? 30;
  const filters: Filters = {};
  for (const f of FILTERS) {
    const v = params.get(f);
    if (v) filters[f] = v;
  }

  const { data, error, isPlaceholderData, refetch } = useQuery({
    queryKey: [...REPORT, days, filters],
    queryFn: () => trafficApi.report(days, filters),
    placeholderData: keepPreviousData,
    staleTime: 60_000,
    refetchInterval: 5 * 60_000,
    retry: false,
  });
  const code = error instanceof DashboardError ? error.code : error ? 'server' : null;

  const change = (next: Record<string, string | null>) => {
    const p = new URLSearchParams(params);
    for (const [k, v] of Object.entries(next)) {
      if (v === null) p.delete(k);
      else p.set(k, v);
    }
    setParams(p);
  };

  let body: ReactNode;
  if (code === 'signin') body = <SignIn />;
  else if (code === 'setup') body = <Setup detail={(error as DashboardError).detail} />;
  else if (code)
    body = (
      <Centered>
        <Notice tone="danger" title="The report could not be loaded">
          The site itself is unaffected. Try again in a moment.
        </Notice>
        <Button className="mt-4" onClick={() => refetch()}>
          Try again
        </Button>
      </Centered>
    );
  else if (!data)
    body = (
      <div className="container-page space-y-5 py-6" aria-busy="true" aria-label="Loading the report">
        <Skeleton className="h-28 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    );
  else
    body = (
      <main id="main" className={clsx('container-page space-y-5 py-6', isPlaceholderData && 'opacity-60')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="display text-3xl">Website traffic</h1>
          <div
            role="group"
            aria-label="Period"
            className="flex flex-wrap rounded-full border border-line bg-white p-1"
          >
            {RANGES.map(([d, name]) => (
              <button
                key={d}
                type="button"
                aria-pressed={d === days}
                onClick={() => change({ days: String(d) })}
                className={clsx(
                  'rounded-full px-2.5 py-1.5 text-sm font-semibold sm:px-3.5',
                  d === days ? 'bg-forest text-white' : 'text-forest hover:bg-sage',
                )}
              >
                {name}
              </button>
            ))}
          </div>
        </div>
        <ActiveFilters filters={filters} change={change} />
        <Live />
        <Report r={data} change={change} />
        <Footnotes report={data} />
      </main>
    );

  return (
    <div className="min-h-dvh bg-cream/60">
      <Seo title="Website traffic" noindex />
      <header className="border-b border-line bg-paper">
        <div className="container-page flex h-16 items-center justify-between">
          <Link to="/" aria-label="FARMORA shop">
            <Logo />
          </Link>
          {data && !code && <SignOut />}
        </div>
      </header>
      {body}
    </div>
  );
}

function Centered({ children }: { children: ReactNode }) {
  return (
    <main id="main" className="mx-auto max-w-lg px-4 py-16">
      {children}
    </main>
  );
}

function SignIn() {
  const [password, setPassword] = useState('');
  const qc = useQueryClient();
  const signIn = useMutation({
    mutationFn: () => trafficApi.signIn(password),
    onSuccess: () => {
      // The owner's own browsing would only blur the numbers.
      excludeByDefault();
      return qc.resetQueries({ queryKey: REPORT });
    },
  });
  const wrong = signIn.error instanceof DashboardError && signIn.error.code === 'signin';
  return (
    <Centered>
      <h1 className="display text-4xl">Website traffic</h1>
      <p className="mt-2 text-muted">Only for the FARMORA team.</p>
      <form
        noValidate
        className="mt-6 space-y-4"
        onSubmit={(e: FormEvent) => {
          e.preventDefault();
          if (password) signIn.mutate();
        }}
      >
        <TextField
          label="Dashboard password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={
            signIn.error
              ? wrong
                ? "That password isn't right."
                : 'Could not sign in. Please try again.'
              : undefined
          }
        />
        <Button type="submit" loading={signIn.isPending}>
          Open the dashboard
        </Button>
      </form>
    </Centered>
  );
}

function SignOut() {
  const qc = useQueryClient();
  const out = useMutation({
    mutationFn: trafficApi.signOut,
    onSuccess: () => qc.resetQueries({ queryKey: REPORT }),
  });
  return (
    <Button variant="ghost" size="sm" loading={out.isPending} onClick={() => out.mutate()}>
      <Icon name="logout" size={16} /> Sign out
    </Button>
  );
}

function Setup({ detail }: { detail?: { database: boolean; password: boolean } }) {
  const step = (done: boolean | undefined, title: string, text: ReactNode) => (
    <li className="flex gap-3 rounded-2xl border border-line bg-white p-5">
      <Icon name={done ? 'check' : 'info'} size={20} className="mt-0.5 shrink-0 text-leaf-700" />
      <div>
        <p className="font-semibold text-forest">
          {title}
          {done && ' (done)'}
        </p>
        <p className="mt-1 text-sm text-muted">{text}</p>
      </div>
    </li>
  );
  return (
    <Centered>
      <h1 className="display text-4xl">Finish setting up traffic</h1>
      <p className="mt-2 text-muted">
        Visits start counting once both steps are done and the site is redeployed.
      </p>
      <ol className="mt-6 space-y-3">
        {step(
          detail?.database,
          'Connect a database',
          'In Vercel, open the farmora project, choose Storage, create a Neon Postgres database in Singapore and connect it to this project.',
        )}
        {step(
          detail?.password,
          'Choose a dashboard password',
          'In the project’s Settings, under Environment Variables, add ANALYTICS_PASSWORD with at least 12 characters.',
        )}
      </ol>
    </Centered>
  );
}

const FILTER_NAMES: Record<FilterKey, string> = {
  channel: 'Channel',
  source: 'Source',
  campaign: 'Campaign',
  country: 'Country',
  region: 'State',
  city: 'City',
  device: 'Device',
  browser: 'Browser',
  os: 'System',
  language: 'Language',
};

type Change = (next: Record<string, string | null>) => void;

function ActiveFilters({ filters, change }: { filters: Filters; change: Change }) {
  const on = FILTERS.filter((f) => filters[f]);
  if (!on.length) return null;
  const show = (f: FilterKey) => {
    const v = filters[f]!;
    if (f === 'country') return countryName(v);
    if (f === 'region') return regionName(`${filters.country ?? 'IN'}|${v}`);
    if (f === 'language') return languageName(v);
    return v;
  };
  return (
    <div className="flex flex-wrap items-center gap-2 text-sm">
      <span className="text-muted">Showing only</span>
      {on.map((f) => (
        <button
          key={f}
          type="button"
          onClick={() => change({ [f]: null })}
          aria-label={`Remove filter ${FILTER_NAMES[f]}: ${show(f)}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-leaf bg-sage px-3 py-1 font-semibold text-forest"
        >
          {FILTER_NAMES[f]}: {show(f)} <Icon name="close" size={14} />
        </button>
      ))}
      <button
        type="button"
        onClick={() => change(Object.fromEntries(FILTERS.map((f) => [f, null])))}
        className="font-semibold text-forest underline-offset-4 hover:underline"
      >
        Clear all
      </button>
    </div>
  );
}

function Live() {
  const { data } = useQuery({
    queryKey: [...REPORT, 'live'],
    queryFn: trafficApi.live,
    refetchInterval: 30_000,
    retry: false,
  });
  if (!data) return <Skeleton className="h-14 rounded-2xl" />;
  return (
    <section
      aria-label="On the site now"
      className="flex flex-wrap items-center gap-x-6 gap-y-1 rounded-2xl bg-forest px-5 py-3.5 text-sm text-white"
    >
      <p className="font-semibold">
        <span
          aria-hidden="true"
          className={clsx(
            'mr-2 inline-block size-2.5 rounded-full',
            data.visitors ? 'bg-[#8fd19e]' : 'bg-white/40',
          )}
        />
        {data.visitors === 0
          ? 'Nobody on the site right now'
          : `${count(data.visitors)} ${data.visitors === 1 ? 'person' : 'people'} on the site now`}
      </p>
      {data.pages.length > 0 && (
        <p className="text-[#d5e2d2]">
          Viewing{' '}
          {data.pages
            .slice(0, 3)
            .map((p) => `${pageName(p.name)} (${p.visitors})`)
            .join(', ')}
        </p>
      )}
      {data.cities.length > 0 && (
        <p className="text-[#d5e2d2]">
          From{' '}
          {data.cities
            .slice(0, 3)
            .map((c) => cityName(c.name))
            .join('; ')}
        </p>
      )}
    </section>
  );
}

function Stat({
  label,
  value,
  sub,
  now,
  before,
}: {
  label: string;
  value: string;
  sub: string;
  now?: number;
  before?: number;
}) {
  const change = before ? Math.round((((now ?? 0) - before) / before) * 100) : null;
  return (
    <div className="rounded-2xl border border-line bg-white p-4">
      <p className="text-sm font-semibold text-muted">{label}</p>
      <p className="mt-1 flex flex-wrap items-baseline gap-x-2">
        <span className="text-2xl font-bold text-forest">{value}</span>
        {change !== null && (
          <span
            title="Compared with the period before"
            className={clsx('text-sm font-semibold', change < 0 ? 'text-danger' : 'text-leaf-700')}
          >
            {change > 0 ? '+' : change < 0 ? '−' : ''}
            {Math.abs(change)}%
          </span>
        )}
      </p>
      <p className="mt-0.5 text-xs text-muted">{sub}</p>
    </div>
  );
}

function Report({ r, change }: { r: TrafficReport; change: Change }) {
  const t = r.totals;
  const p = r.previous;
  if (t.sessions === 0) {
    return (
      <Notice title="No visits in this period">
        Visits appear here within a few seconds. Your own browser is left out; open the shop in a private
        window to see a test visit.
      </Notice>
    );
  }
  const list = (
    rows: Row[],
    name: string,
    opts: {
      label?: (n: string) => string;
      pick?: (n: string) => Record<string, string>;
      empty?: string;
    } = {},
  ) => (
    <RankedList
      heads={[name, 'Visitors', 'Views']}
      empty={opts.empty ?? 'Nothing recorded yet.'}
      items={rows.map((x) => {
        const label = opts.label?.(x.name) ?? x.name;
        return {
          key: x.name,
          label,
          title: label,
          value: x.visitors,
          cells: [count(x.visitors), count(x.views)],
          onPick: opts.pick ? () => change(opts.pick!(x.name)) : undefined,
        };
      })}
    />
  );
  const place = (key: string) => {
    const [country, region, city] = key.split('|');
    return Object.fromEntries(Object.entries({ country, region, city }).filter(([, v]) => v)) as Record<
      string,
      string
    >;
  };

  return (
    <>
      <section
        aria-label="Different people"
        className="grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-4"
      >
        {(
          [
            ['Different people today', r.active.day],
            ['Last 7 days', r.active.week],
            ['Last 30 days', r.active.month],
            [
              r.active.since ? `Since ${formatDateTime(r.active.since).split(',')[0]}` : 'All time',
              r.active.all,
            ],
          ] as const
        ).map(([label, n]) => (
          <div key={label} className="flex items-baseline justify-between gap-3 bg-white px-5 py-4 sm:block">
            <p className="text-sm font-semibold text-muted">{label}</p>
            <p className="text-3xl font-bold text-forest">{count(n)}</p>
          </div>
        ))}
      </section>

      <section aria-label="This period" className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="Visitors"
          value={count(t.visitors)}
          now={t.visitors}
          before={p.visitors}
          sub={`${count(t.newVisitors)} new, ${count(t.returningVisitors)} returning`}
        />
        <Stat
          label="Visits"
          value={count(t.sessions)}
          now={t.sessions}
          before={p.sessions}
          sub={`${(t.sessions / Math.max(1, t.visitors)).toFixed(1)} per visitor`}
        />
        <Stat
          label="Page views"
          value={count(t.views)}
          now={t.views}
          before={p.views}
          sub={`${(t.views / t.sessions).toFixed(1)} per visit`}
        />
        <Stat
          label="Time per visit"
          value={duration(t.secondsPerSession)}
          now={t.secondsPerSession}
          before={p.secondsPerSession}
          sub="actively on the page"
        />
        <Stat
          label="Engaged visits"
          value={`${percent(t.engagedSessions, t.sessions)}%`}
          now={percent(t.engagedSessions, t.sessions)}
          before={percent(p.engagedSessions, p.sessions)}
          sub="10 seconds, 2 pages or an action"
        />
        <Stat
          label="Orders"
          value={count(t.orders)}
          now={t.orders}
          before={p.orders}
          sub={`${money(Math.round(t.revenue))} in total`}
        />
      </section>

      <Card title="Visitors and page views per day">
        <TrendChart series={r.series} />
      </Card>

      <div className="grid gap-5 lg:grid-cols-2">
        <Card title="From visit to order" note="How many visitors reached each step.">
          <Funnel steps={r.funnel} />
        </Card>
        <TabbedCard
          title="Where visitors came from"
          tabs={[
            { name: 'Channels', body: list(r.channels, 'Channel', { pick: (channel) => ({ channel }) }) },
            {
              name: 'Websites and links',
              body: list(r.sources, 'Source', { pick: (source) => ({ source }) }),
            },
            {
              name: 'Campaigns',
              body: list(r.campaigns, 'Campaign', {
                pick: (campaign) => ({ campaign }),
                empty:
                  'None yet. Add ?utm_source=whatsapp&utm_campaign=diwali to a link you share to see it here.',
              }),
            },
          ]}
        />
        <TabbedCard
          title="Location"
          tabs={[
            { name: 'Cities', body: list(r.cities, 'City', { label: cityName, pick: place }) },
            { name: 'States', body: list(r.regions, 'State', { label: regionName, pick: place }) },
            {
              name: 'Countries',
              body: list(r.countries, 'Country', { label: countryName, pick: (country) => ({ country }) }),
            },
            {
              name: 'PIN codes checked',
              body: (
                <RankedList
                  heads={['PIN code', 'Visitors']}
                  empty="Nobody has checked a PIN code in this period."
                  items={r.pins.map((x) => ({
                    key: x.pin,
                    label: `${x.pin}${x.served ? '' : ' (not delivered yet)'}`,
                    title: x.pin,
                    value: x.visitors,
                    cells: [count(x.visitors)],
                  }))}
                />
              ),
            },
          ]}
        />
        <TabbedCard
          title="Devices"
          tabs={[
            { name: 'Type', body: list(r.devices, 'Device', { pick: (device) => ({ device }) }) },
            { name: 'Browser', body: list(r.browsers, 'Browser', { pick: (browser) => ({ browser }) }) },
            { name: 'System', body: list(r.systems, 'System', { pick: (os) => ({ os }) }) },
            { name: 'Screen', body: list(r.screens, 'Screen size') },
            {
              name: 'Language',
              body: list(r.languages, 'Device language', {
                label: languageName,
                pick: (language) => ({ language }),
              }),
            },
            {
              name: 'Shop language',
              body: list(r.siteLanguages, 'Shop shown in', { label: siteLanguageName }),
            },
          ]}
        />
        <TabbedCard
          title="Pages"
          className="lg:col-span-2"
          tabs={[
            {
              name: 'Most viewed',
              body: (
                <RankedList
                  heads={['Page', 'Visitors', 'Views', 'Avg time', 'Scrolled']}
                  phoneCols={3}
                  empty="Nothing recorded yet."
                  items={r.pages.map((x) => ({
                    key: x.name,
                    label: pageName(x.name),
                    title: x.name,
                    value: x.views,
                    cells: [
                      count(x.visitors),
                      count(x.views),
                      duration(x.seconds),
                      x.scroll === null ? '–' : `${x.scroll}%`,
                    ],
                  }))}
                />
              ),
            },
            { name: 'First page', body: list(r.landingPages, 'Visits began on', { label: pageName }) },
            { name: 'Last page', body: list(r.exitPages, 'Visits ended on', { label: pageName }) },
            {
              name: 'Broken links',
              body: list(r.brokenPages, 'Missing page', { empty: 'No missing pages in this period.' }),
            },
          ]}
        />
        <Card title="Products" note="People who looked, people who added it to a basket, and packs ordered.">
          <RankedList
            heads={['Product', 'Looked', 'Added', 'Ordered']}
            empty="No products viewed in this period."
            items={r.products.map((x) => ({
              key: x.slug,
              label: productLabel(x.slug),
              title: productLabel(x.slug),
              value: x.viewers,
              cells: [count(x.viewers), count(x.adders), count(x.ordered)],
            }))}
          />
        </Card>
        <TabbedCard
          title="What people do"
          tabs={[
            {
              name: 'Searches',
              body: (
                <RankedList
                  heads={['Searched for', 'Times', 'Found']}
                  empty="No searches in this period."
                  items={r.searches.map((x) => ({
                    key: x.term,
                    label: x.term,
                    title: x.term,
                    value: x.searches,
                    cells: [count(x.searches), x.results === 0 ? 'Nothing' : (x.results ?? '–')],
                  }))}
                />
              ),
            },
            {
              name: 'Actions',
              body: (
                <RankedList
                  heads={['Action', 'Visitors', 'Times']}
                  empty="No actions in this period."
                  items={r.actions.map((x) => ({
                    key: x.kind,
                    label: actionName(x.kind),
                    title: actionName(x.kind),
                    value: x.visitors,
                    cells: [count(x.visitors), count(x.times)],
                  }))}
                />
              ),
            },
          ]}
        />
        <Card title="Busy hours" note="Visits by day and hour, India time.">
          <BusyHours hours={r.hours} />
        </Card>
        <Card
          title="Do people come back?"
          note="Share of each week's new visitors seen again in later weeks."
        >
          <Retention rows={r.retention} />
        </Card>
        <Card title="Speed" note="What three in four visits get, or better.">
          <Speed vitals={r.vitals} />
        </Card>
        <Card title="Errors visitors hit">
          {r.errors.length === 0 ? (
            <p className="text-sm text-muted">None in this period.</p>
          ) : (
            <ul className="space-y-3 text-sm">
              {r.errors.slice(0, 8).map((e) => (
                <li key={e.message}>
                  <p className="break-words">{e.message}</p>
                  <p className="text-xs text-muted">
                    {count(e.times)} times, {count(e.visitors)} visitors, last on {formatDateTime(e.lastAt)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}

function Speed({ vitals }: { vitals: TrafficReport['vitals'] }) {
  if (!vitals.length) return <p className="text-sm text-muted">No measurements yet.</p>;
  return (
    <dl className="space-y-3">
      {vitals.map((v) => {
        const m = VITALS[v.name];
        if (!m) return null;
        const state =
          v.p75 <= m.good
            ? { name: 'Good', icon: 'check' as const, style: 'text-leaf-700' }
            : v.p75 <= m.poor
              ? { name: 'Needs work', icon: 'info' as const, style: 'text-warn-ink' }
              : { name: 'Poor', icon: 'alert' as const, style: 'text-danger' };
        return (
          <div key={v.name} className="flex items-center justify-between gap-3 text-sm">
            <dt>
              {m.name} <span className="text-muted">({v.name})</span>
            </dt>
            <dd className="flex items-center gap-3">
              <span className="font-semibold tabular-nums">{m.show(v.p75)}</span>
              <span className={clsx('flex w-28 items-center gap-1.5 font-semibold', state.style)}>
                <Icon name={state.icon} size={16} /> {state.name}
              </span>
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

function Footnotes({ report }: { report: TrafficReport }) {
  const [out, setOut] = useState(isOptedOut);
  const confirm = useConfirm();
  const toast = useToast();
  const qc = useQueryClient();
  const clear = useMutation({
    mutationFn: trafficApi.clear,
    onSuccess: ({ deleted }) => {
      toast(`Deleted ${count(deleted)} records.`);
      return qc.invalidateQueries({ queryKey: REPORT });
    },
    onError: () => toast('The data could not be deleted. Please try again.', { tone: 'error' }),
  });

  const download = () => {
    const url = URL.createObjectURL(new Blob(['\ufeff', toCsv(report)], { type: 'text/csv' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = `farmora-traffic-${report.days}-days-to-${report.series.at(-1)?.date}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section aria-label="Settings" className="space-y-4 border-t border-line pt-5 text-sm">
      <div className="flex flex-wrap gap-2.5">
        <Button variant="outline" size="sm" onClick={download}>
          <Icon name="download" size={16} /> Download as spreadsheet (CSV)
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={() => {
            setOptedOut(!out);
            setOut(!out);
          }}
        >
          <Icon name="eye" size={16} /> {out ? 'Count this browser' : "Don't count this browser"}
        </Button>
        <Button
          variant="danger"
          size="sm"
          loading={clear.isPending}
          onClick={async () => {
            const ok = await confirm({
              title: 'Delete all traffic data?',
              message: 'Every recorded visit is deleted for good and the report starts from zero.',
              confirmLabel: 'Delete all traffic data',
              destructive: true,
            });
            if (ok) clear.mutate();
          }}
        >
          <Icon name="trash" size={16} /> Delete all data
        </Button>
      </div>
      <p className="max-w-3xl text-muted">
        {out
          ? 'Your visits from this browser are not counted. To leave out another device, open the shop on it once with ?notrack=1 at the end of the address.'
          : 'Your visits from this browser are counted.'}{' '}
        A visitor is one browser, so the same person on a phone and a laptop counts as two. Location comes
        from the internet connection, and mobile networks often report a nearby big city. Known bots are left
        out. Comparisons are with the same number of days before. Records are kept for 400 days.
      </p>
    </section>
  );
}
