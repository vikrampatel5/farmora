import { createHmac, timingSafeEqual } from 'node:crypto';

const COOKIE = 'farmora_analytics';
const DAYS = 30;
export const MIN_PASSWORD = 12;

/** The dashboard password from the server's settings, or null when unset or too short to be safe. */
export function configuredPassword(): string | null {
  const p = process.env.ANALYTICS_PASSWORD ?? '';
  return p.length >= MIN_PASSWORD ? p : null;
}

const digest = (key: string, v: string) => createHmac('sha256', key).update(v).digest();
const sign = (password: string, exp: number) =>
  digest(password, `farmora-analytics-session:${exp}`).toString('base64url');

export function passwordMatches(password: string, given: unknown): boolean {
  if (typeof given !== 'string') return false;
  return timingSafeEqual(digest('compare', password), digest('compare', given));
}

const cookie = (value: string, maxAge: number) =>
  `${COOKIE}=${value}; Path=/api/analytics; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Strict`;

/** Signed with the password itself, so changing the password signs every device out. */
export function sessionCookie(password: string, now = Date.now()): string {
  const exp = now + DAYS * 86_400_000;
  return cookie(`${exp}.${sign(password, exp)}`, DAYS * 86_400);
}
export const clearedCookie = () => cookie('', 0);

export function isSignedIn(request: Request, password: string, now = Date.now()): boolean {
  const raw = request.headers
    .get('cookie')
    ?.split(';')
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${COOKIE}=`))
    ?.slice(COOKIE.length + 1);
  const [exp, sig] = raw?.split('.') ?? [];
  if (!exp || !sig || !(Number(exp) > now)) return false;
  const want = Buffer.from(sign(password, Number(exp)));
  const got = Buffer.from(sig);
  return want.length === got.length && timingSafeEqual(want, got);
}
