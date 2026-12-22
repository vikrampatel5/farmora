import { clsx } from 'clsx';
import { useState, type FormEvent } from 'react';
import { engagementApi } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { Spinner } from '@/components/ui/Spinner';
import { track } from '@/lib/analytics';

export function NewsletterForm({ inverse }: { inverse?: boolean }) {
  const [email, setEmail] = useState('');
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<{ status: 'idle' | 'busy' | 'done' | 'error'; message?: string }>({
    status: 'idle',
  });

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setState({ status: 'busy' });
    try {
      const r = await engagementApi.subscribeNewsletter(email, consent);
      setState({ status: 'done', message: r.message });
      track('newsletter');
      setEmail('');
      setConsent(false);
    } catch (err) {
      setState({ status: 'error', message: errorMessage(err) });
    }
  };

  const id = inverse ? 'nl-footer' : 'nl-main';
  return (
    <form onSubmit={submit} noValidate className="mt-4 space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <label htmlFor={`${id}-email`} className="sr-only">
          Email address
        </label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="Your email address"
          className={clsx(
            'h-12 min-w-0 flex-1 rounded-full border px-5 text-[0.95rem] focus:ring-3 focus:outline-none',
            inverse
              ? 'border-white/20 bg-white/10 text-white placeholder:text-[#b8c7b5] focus:ring-gold/40'
              : 'border-line bg-white focus:border-leaf focus:ring-leaf/25',
          )}
        />
        <button
          type="submit"
          disabled={state.status === 'busy'}
          className={clsx(
            'inline-flex h-12 items-center justify-center gap-2 rounded-full px-6 font-semibold transition',
            inverse
              ? 'bg-gold text-forest-900 hover:bg-[#e3b463]'
              : 'bg-forest text-white hover:bg-forest-700',
          )}
        >
          {state.status === 'busy' && <Spinner />} Keep me posted
        </button>
      </div>
      <label className={clsx('flex items-start gap-2.5 text-sm', inverse ? 'text-[#c8d5c5]' : 'text-muted')}>
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 size-4 accent-gold"
        />
        <span>Yes, email me seasonal picks and harvest notes. I can unsubscribe at any time.</span>
      </label>
      <p
        aria-live="polite"
        className={clsx(
          'text-sm font-semibold',
          state.status === 'error'
            ? inverse
              ? 'text-[#f2b8ae]'
              : 'text-danger'
            : inverse
              ? 'text-[#e9c477]'
              : 'text-leaf-700',
        )}
      >
        {state.message}
      </p>
    </form>
  );
}
