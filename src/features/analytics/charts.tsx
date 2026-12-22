import { clsx } from 'clsx';
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { formatDay } from '@/lib/dates';
import { count, percent } from './labels';
import type { TrafficReport } from './types';

export function Card({
  title,
  note,
  children,
  className,
}: {
  title: string;
  note?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={clsx('min-w-0 rounded-2xl border border-line bg-white p-5', className)}>
      <h2 className="font-sans text-base font-bold text-forest">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-muted">{note}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** Rounds an axis top up to a clean number. */
export function niceMax(v: number): number {
  if (v <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(v));
  return [1, 2, 4, 5, 10].map((m) => m * step).find((m) => m >= v)!;
}

const SERIES = [
  { key: 'views', name: 'Page views', color: '#c98a1f' },
  { key: 'visitors', name: 'Visitors', color: '#2f7d4f' },
] as const;

export function TrendChart({ series }: { series: TrafficReport['series'] }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(720);
  const [at, setAt] = useState<number | null>(null);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.max(260, e!.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const height = 240;
  const pad = { top: 10, right: 12, bottom: 26, left: 44 };
  const max = niceMax(Math.max(...series.map((d) => d.views), ...series.map((d) => d.visitors)));
  const x = (i: number) =>
    pad.left + (series.length < 2 ? 0.5 : i / (series.length - 1)) * (width - pad.left - pad.right);
  const y = (v: number) => pad.top + (1 - v / max) * (height - pad.top - pad.bottom);
  const line = (k: 'views' | 'visitors') =>
    series.map((d, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(d[k]).toFixed(1)}`).join('');
  const every = Math.max(1, Math.ceil(series.length / Math.max(2, Math.floor(width / 90))));
  const day = at === null ? null : series[at];

  const onKey = (e: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    setAt((i) => Math.max(0, Math.min(series.length - 1, (i ?? series.length - 1) + move)));
  };

  return (
    <div>
      <ul className="mb-2 flex gap-5 text-sm text-ink">
        {[...SERIES].reverse().map((s) => (
          <li key={s.key} className="flex items-center gap-2">
            <span className="h-0.5 w-4 rounded" style={{ background: s.color }} />
            {s.name}
          </li>
        ))}
      </ul>
      <div
        ref={box}
        className="relative"
        role="group"
        tabIndex={0}
        aria-label="Visitors and page views per day. Use the left and right arrow keys to read each day."
        onKeyDown={onKey}
        onBlur={() => setAt(null)}
        onPointerLeave={() => setAt(null)}
        onPointerMove={(e) => {
          const px = e.clientX - e.currentTarget.getBoundingClientRect().left;
          const span = width - pad.left - pad.right;
          const i = Math.round(((px - pad.left) / span) * (series.length - 1));
          setAt(Math.max(0, Math.min(series.length - 1, i || 0)));
        }}
      >
        <svg width={width} height={height} aria-hidden="true" className="block max-w-full">
          {[0, 0.5, 1].map((t) => (
            <g key={t}>
              <line x1={pad.left} x2={width - pad.right} y1={y(max * t)} y2={y(max * t)} stroke="#e3e4d8" />
              <text x={pad.left - 8} y={y(max * t) + 4} textAnchor="end" fontSize="12" fill="#5c6b5f">
                {count(max * t)}
              </text>
            </g>
          ))}
          {series.map((d, i) =>
            // Counted back from today so the latest day is always labelled.
            (series.length - 1 - i) % every === 0 ? (
              <text
                key={d.date}
                x={x(i)}
                y={height - 6}
                textAnchor={i === series.length - 1 && i > 0 ? 'end' : 'middle'}
                fontSize="12"
                fill="#5c6b5f"
              >
                {formatDay(d.date, { day: 'numeric', month: 'short' })}
              </text>
            ) : null,
          )}
          {day && <line x1={x(at!)} x2={x(at!)} y1={pad.top} y2={height - pad.bottom} stroke="#9aa79c" />}
          {SERIES.map((s) => (
            <g key={s.key}>
              <path
                d={line(s.key)}
                fill="none"
                stroke={s.color}
                strokeWidth="2"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
              {(day || series.length === 1) && (
                <circle
                  cx={x(at ?? 0)}
                  cy={y((day ?? series[0]!)[s.key])}
                  r="5"
                  fill={s.color}
                  stroke="#fff"
                  strokeWidth="2"
                />
              )}
            </g>
          ))}
        </svg>
        {day && (
          <div
            role="status"
            className="pointer-events-none absolute top-2 z-10 rounded-xl border border-line bg-white px-3 py-2 text-sm whitespace-nowrap shadow-card"
            style={x(at!) > width / 2 ? { right: width - x(at!) + 12 } : { left: x(at!) + 12 }}
          >
            <p className="font-semibold text-forest">{formatDay(day.date)}</p>
            <p>{count(day.visitors)} visitors</p>
            <p>{count(day.newVisitors)} new</p>
            <p>{count(day.sessions)} visits</p>
            <p>{count(day.views)} page views</p>
          </div>
        )}
      </div>
    </div>
  );
}

export function Funnel({ steps }: { steps: TrafficReport['funnel'] }) {
  const first = steps[0]?.visitors ?? 0;
  return (
    <ol className="space-y-3.5">
      {steps.map((s, i) => {
        const share = percent(s.visitors, first);
        return (
          <li key={s.step}>
            <div className="flex justify-between gap-3 text-sm">
              <span>{s.step}</span>
              <span className="text-muted tabular-nums">
                <b className="font-semibold text-ink">{count(s.visitors)}</b>
                {i > 0 && ` · ${share}%`}
              </span>
            </div>
            <div className="mt-1.5 h-2.5 rounded-r bg-sage">
              <div className="h-full rounded-r bg-[#2f7d4f]" style={{ width: `${share}%` }} />
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export interface ListItem {
  key: string;
  label: ReactNode;
  /** Full text shown on hover when the label may be cut short. */
  title?: string;
  value: number;
  /** Shown instead of the plain number. */
  cells: ReactNode[];
  onPick?: () => void;
}

/** A ranked table whose bars show each row's share of the largest. */
export function RankedList({
  heads,
  items,
  empty,
  phoneCols = 9,
}: {
  heads: string[];
  items: ListItem[];
  empty: string;
  /** Columns after this many show only on wider screens. */
  phoneCols?: number;
}) {
  const [all, setAll] = useState(false);
  if (!items.length) return <p className="py-3 text-sm text-muted">{empty}</p>;
  const max = Math.max(1, ...items.map((i) => i.value));
  const shown = all ? items : items.slice(0, 8);
  return (
    <>
      <table className="w-full table-fixed text-sm">
        <thead>
          <tr className="text-xs text-muted">
            {heads.map((h, i) => (
              <th
                key={h}
                scope="col"
                className={clsx(
                  'pb-1.5 font-semibold',
                  i ? 'w-[3.8rem] pl-2 text-right sm:w-[4.6rem]' : 'text-left',
                  i >= phoneCols && 'hidden sm:table-cell',
                )}
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {shown.map((r) => (
            <tr key={r.key}>
              <td className="py-0.5">
                <div className="relative rounded-r px-2 py-1.5">
                  <span
                    aria-hidden="true"
                    className="absolute inset-y-0 left-0 rounded-r bg-sage"
                    style={{ width: `${(r.value / max) * 100}%` }}
                  />
                  {r.onPick ? (
                    <button
                      type="button"
                      onClick={r.onPick}
                      title={`Show only ${r.title}`}
                      className="relative block w-full truncate text-left underline-offset-4 hover:underline"
                    >
                      {r.label}
                    </button>
                  ) : (
                    <span className="relative block truncate" title={r.title}>
                      {r.label}
                    </span>
                  )}
                </div>
              </td>
              {r.cells.map((c, i) => (
                <td
                  key={i}
                  className={clsx(
                    'pl-2 text-right tabular-nums',
                    i && 'text-muted',
                    i + 1 >= phoneCols && 'hidden sm:table-cell',
                  )}
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {items.length > 8 && (
        <button
          type="button"
          onClick={() => setAll(!all)}
          className="mt-2 text-sm font-semibold text-forest underline-offset-4 hover:underline"
        >
          {all ? 'Show fewer' : `Show all ${items.length}`}
        </button>
      )}
    </>
  );
}

export interface Tab {
  name: string;
  body: ReactNode;
}

export function TabbedCard({ title, tabs, className }: { title: string; tabs: Tab[]; className?: string }) {
  const [on, setOn] = useState(0);
  const id = useId();
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKey = (e: KeyboardEvent) => {
    const move = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (!move) return;
    e.preventDefault();
    const next = (on + move + tabs.length) % tabs.length;
    setOn(next);
    refs.current[next]?.focus();
  };
  return (
    <section className={clsx('min-w-0 rounded-2xl border border-line bg-white p-5', className)}>
      <h2 className="font-sans text-base font-bold text-forest">{title}</h2>
      <div
        role="tablist"
        aria-label={title}
        onKeyDown={onKey}
        className="mt-2 mb-4 flex flex-wrap gap-x-4 border-b border-line"
      >
        {tabs.map((t, i) => (
          <button
            key={t.name}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`${id}-t${i}`}
            aria-selected={i === on}
            aria-controls={`${id}-p`}
            tabIndex={i === on ? 0 : -1}
            onClick={() => setOn(i)}
            className={clsx(
              '-mb-px border-b-2 py-2 text-sm font-semibold',
              i === on ? 'border-forest text-forest' : 'border-transparent text-muted hover:text-forest',
            )}
          >
            {t.name}
          </button>
        ))}
      </div>
      <div role="tabpanel" id={`${id}-p`} aria-labelledby={`${id}-t${on}`} key={on}>
        {tabs[on]!.body}
      </div>
    </section>
  );
}

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const hourName = (h: number) => `${h % 12 || 12} ${h < 12 ? 'am' : 'pm'}`;
/** One hue, light to dark; zero stays nearly white. */
const RAMP = ['#f3f4ee', '#d5e5d3', '#a9cbab', '#75ab80', '#44885a', '#1c5a37'];
const shade = (v: number, max: number) => (v === 0 ? RAMP[0]! : RAMP[Math.ceil((v / max) * 5)]!);

export function BusyHours({ hours }: { hours: TrafficReport['hours'] }) {
  const get = (d: number, h: number) => hours.find((x) => x.weekday === d + 1 && x.hour === h)?.sessions ?? 0;
  const max = Math.max(1, ...hours.map((h) => h.sessions));
  const peak = hours.reduce<TrafficReport['hours'][number] | null>(
    (a, b) => (!a || b.sessions > a.sessions ? b : a),
    null,
  );
  return (
    <div>
      <p className="mb-3 text-sm">
        {peak && peak.sessions > 0
          ? `Busiest: ${DAYS[peak.weekday - 1]} at ${hourName(peak.hour)}, with ${count(peak.sessions)} visits.`
          : 'No visits yet.'}
      </p>
      <table className="w-full table-fixed border-separate border-spacing-0.5 text-xs text-muted">
        <caption className="sr-only">Visits by day of the week and hour, India time</caption>
        <thead>
          <tr>
            <td className="w-8" />
            {Array.from({ length: 24 }, (_, h) => (
              <th key={h} scope="col" className="overflow-visible text-left font-normal whitespace-nowrap">
                {h % 6 === 0 ? (
                  <span className="inline-block w-0">{hourName(h)}</span>
                ) : (
                  <span className="sr-only">{hourName(h)}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {DAYS.map((d, i) => (
            <tr key={d}>
              <th scope="row" className="text-left font-normal">
                {d}
              </th>
              {Array.from({ length: 24 }, (_, h) => {
                const v = get(i, h);
                return (
                  <td
                    key={h}
                    title={`${d} ${hourName(h)}: ${count(v)} visits`}
                    className="h-6 rounded-[3px]"
                    style={{ background: shade(v, max) }}
                  >
                    <span className="sr-only">{v}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 flex items-center gap-1 text-xs text-muted">
        Fewer
        {RAMP.map((c) => (
          <span key={c} className="size-3 rounded-[3px]" style={{ background: c }} />
        ))}
        More
      </p>
    </div>
  );
}

export function Retention({ rows }: { rows: TrafficReport['retention'] }) {
  if (!rows.length) return <p className="text-sm text-muted">Shows after the first visitors arrive.</p>;
  const widest = Math.max(...rows.map((r) => r.kept.length));
  return (
    <div className="overflow-x-auto" tabIndex={0} role="group" aria-label="Weekly return rates">
      <table className="w-full min-w-[30rem] border-separate border-spacing-0.5 text-sm tabular-nums">
        <thead>
          <tr className="text-xs text-muted">
            <th scope="col" className="pr-3 text-left font-semibold">
              First came in week of
            </th>
            <th scope="col" className="pr-2 text-right font-semibold">
              People
            </th>
            {Array.from({ length: widest - 1 }, (_, i) => (
              <th key={i} scope="col" className="text-center font-semibold">
                +{i + 1} wk
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.week}>
              <th scope="row" className="py-1 pr-3 text-left font-normal whitespace-nowrap">
                {formatDay(r.week, { day: 'numeric', month: 'short' })}
              </th>
              <td className="pr-2 text-right">{count(r.size)}</td>
              {Array.from({ length: widest - 1 }, (_, i) => {
                const n = r.kept[i + 1];
                if (n === undefined) return <td key={i} />;
                const p = percent(n, r.size);
                const step = p === 0 ? 0 : Math.min(5, Math.ceil(p / 12));
                return (
                  <td
                    key={i}
                    title={`${count(n)} of ${count(r.size)} came back`}
                    className={clsx('rounded-[3px] text-center', step >= 4 ? 'text-white' : 'text-ink')}
                    style={{ background: RAMP[step] }}
                  >
                    {p}%
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
