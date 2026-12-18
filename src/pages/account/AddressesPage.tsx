import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Icon } from '@/components/ui/Icon';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useAddresses } from '@/features/account/hooks';
import { AddressForm } from '@/features/checkout/AddressForm';
import { Panel } from './shared';

export default function AddressesPage() {
  const { data = [], isLoading } = useAddresses();
  const [adding, setAdding] = useState(false);
  const qc = useQueryClient();
  const confirm = useConfirm();
  const toast = useToast();
  const refresh = () => qc.invalidateQueries({ queryKey: qk.addresses });
  const remove = useMutation({
    mutationFn: accountApi.removeAddress,
    onSuccess: () => (refresh(), toast('Address removed')),
  });
  const makeDefault = useMutation({ mutationFn: accountApi.setDefaultAddress, onSuccess: refresh });

  return (
    <Panel
      title="Saved addresses"
      action={
        !adding && (
          <Button size="sm" onClick={() => setAdding(true)}>
            <Icon name="plus" size={16} /> Add address
          </Button>
        )
      }
    >
      {adding && (
        <div className="mb-6 rounded-2xl bg-cream p-5">
          <AddressForm
            onCancel={() => setAdding(false)}
            onSubmit={async (a) => {
              await accountApi.addAddress(a);
              await refresh();
              setAdding(false);
              toast('Address saved');
            }}
          />
        </div>
      )}
      {isLoading ? (
        <Skeleton className="h-28 rounded-2xl" />
      ) : data.length === 0 && !adding ? (
        <EmptyState
          icon="pin"
          title="No saved addresses."
          action={<Button onClick={() => setAdding(true)}>Add your first address</Button>}
        >
          Save an address to check out faster.
        </EmptyState>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {data.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line p-4">
              <p className="flex items-center gap-2 font-semibold text-forest">
                {a.label} · {a.name}
                {a.isDefault && <span className="rounded-full bg-sage px-2 py-0.5 text-xs">Default</span>}
              </p>
              <p className="mt-1 text-sm text-muted">
                {a.line1}
                {a.landmark && `, ${a.landmark}`}, {a.city} {a.pin}
                <br />
                {a.phone}
              </p>
              <div className="mt-3 flex gap-3 text-sm">
                {!a.isDefault && (
                  <button
                    type="button"
                    className="font-semibold text-forest hover:underline"
                    onClick={() => makeDefault.mutate(a.id)}
                  >
                    Make default
                  </button>
                )}
                <button
                  type="button"
                  className="text-muted hover:text-danger hover:underline"
                  onClick={async () => {
                    if (
                      await confirm({
                        title: 'Remove this address?',
                        message: `${a.label}: ${a.line1}, ${a.pin}`,
                        confirmLabel: 'Remove',
                        destructive: true,
                      })
                    )
                      remove.mutate(a.id);
                  }}
                >
                  Remove
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
