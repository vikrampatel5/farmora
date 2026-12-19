import { createHttpTransport } from './http';
import { createLocalTransport } from './local';
import type { Transport } from './transport';

export type ApiMode = 'local' | 'http';

export const apiMode: ApiMode = import.meta.env.VITE_API_MODE === 'http' ? 'http' : 'local';

function createDefaultTransport(): Transport {
  if (apiMode === 'http') {
    const base = import.meta.env.VITE_API_BASE_URL;
    if (!base) throw new Error('VITE_API_BASE_URL must be set when VITE_API_MODE=http');
    return createHttpTransport(base);
  }
  return createLocalTransport({ latencyMs: import.meta.env.MODE === 'test' ? 0 : 160 });
}

let transport: Transport | null = null;

/** The one place the app gets its transport from. Tests swap it with setTransport(). */
export function getTransport(): Transport {
  transport ??= createDefaultTransport();
  return transport;
}

export function setTransport(next: Transport) {
  transport = next;
}

export const isDemo = () => getTransport().mode === 'local';
