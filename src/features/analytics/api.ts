import type { Filters, LiveReport, TrafficReport } from './types';

export class DashboardError extends Error {
  code: 'signin' | 'setup' | 'server';
  detail?: { database: boolean; password: boolean };
  constructor(code: DashboardError['code'], detail?: DashboardError['detail']) {
    super(code);
    this.code = code;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/analytics/${path}`, init).catch(() => null);
  if (!res || !res.headers.get('content-type')?.includes('json')) throw new DashboardError('server');
  const body = (await res.json()) as Record<string, unknown>;
  if (res.ok) return body as T;
  if (res.status === 401) throw new DashboardError('signin');
  if (body.error === 'setup') {
    throw new DashboardError('setup', {
      database: body.database !== false,
      password: body.password === true,
    });
  }
  throw new DashboardError('server');
}

export const trafficApi = {
  report: (days: number, filters: Filters) =>
    request<TrafficReport>(`report?${new URLSearchParams({ days: String(days), ...filters })}`),
  live: () => request<LiveReport>('report?live=1'),
  signIn: (password: string) =>
    request('session', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ password }),
    }),
  signOut: () => request('session', { method: 'DELETE' }),
  clear: () => request<{ deleted: number }>('report', { method: 'DELETE' }),
};
