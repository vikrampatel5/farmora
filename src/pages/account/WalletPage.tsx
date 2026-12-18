import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '@/api/endpoints';
import { errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import { Button } from '@/components/ui/Button';
import { Notice } from '@/components/ui/Notice';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useWallet } from '@/features/account/hooks';
import { formatDateTime } from '@/lib/dates';
import { money } from '@/lib/format';
import { Panel } from './shared';

export default function WalletPage() {
  const { data: w, isLoading } = useWallet();
  const qc = useQueryClient();
  const toast = useToast();
  const redeem = useMutation({
    mutationFn: accountApi.redeemPoints,
    onSuccess: (next) => {
      qc.setQueryData(qk.wallet, next);
      toast('100 points redeemed for ₹10 credit');
    },
    onError: (e) => toast(errorMessage(e), { tone: 'error' }),
  });
  if (isLoading || !w) return <Skeleton className="h-80 rounded-3xl" />;
  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-3xl bg-forest p-6 text-white">
          <span className="text-xs font-bold tracking-[0.14em] text-[#e9c477] uppercase">
            FARMORA rewards
          </span>
          <p className="mt-2 font-display text-5xl">{w.points}</p>
          <p className="text-[#d7e1d5]">points · 1 point per ₹10 spent</p>
          <Button
            variant="gold"
            className="mt-5"
            disabled={w.points < 100}
            loading={redeem.isPending}
            onClick={() => redeem.mutate()}
          >
            Redeem 100 points for ₹10
          </Button>
        </div>
        <div className="rounded-3xl border border-line bg-white p-6">
          <span className="text-xs font-bold tracking-[0.14em] text-leaf-700 uppercase">Store credit</span>
          <p className="mt-2 font-display text-5xl text-forest">{money(w.credit)}</p>
          <p className="text-muted">Usable at checkout once online payments launch.</p>
        </div>
      </div>
      <Panel title="Refer a friend">
        <p className="text-muted">Share your code. Referral rewards will be confirmed before launch.</p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <code className="rounded-xl bg-cream px-4 py-2.5 font-mono text-lg text-forest">
            {w.referralCode}
          </code>
          <Button
            variant="outline"
            onClick={() => {
              navigator.clipboard?.writeText(w.referralCode).then(
                () => toast('Referral code copied'),
                () => toast(`Your code: ${w.referralCode}`, { tone: 'info' }),
              );
            }}
          >
            Copy code
          </Button>
        </div>
      </Panel>
      <Panel title="Points history">
        <ul className="divide-y divide-line">
          {w.transactions.map((t) => (
            <li key={t.id} className="flex justify-between gap-3 py-3 text-[0.95rem]">
              <span>
                <span className="block text-forest">{t.description}</span>
                <span className="text-xs text-muted">{formatDateTime(t.createdAt)}</span>
              </span>
              <span className={t.points >= 0 ? 'font-semibold text-leaf-700' : 'font-semibold text-danger'}>
                {t.points >= 0 ? '+' : ''}
                {t.points} pts
                {t.credit ? ` · +${money(t.credit)}` : ''}
              </span>
            </li>
          ))}
        </ul>
        <Notice tone="warn" className="mt-4">
          Points and credit are sample values in this preview. In production, balances come only from
          FARMORA's audited ledger.
        </Notice>
      </Panel>
    </div>
  );
}
