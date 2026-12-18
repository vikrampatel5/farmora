export function uid(prefix = ''): string {
  const raw =
    globalThis.crypto?.randomUUID?.() ??
    `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 10)}`;
  return prefix + raw.replace(/-/g, '').slice(0, 12);
}
