import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { useLists } from '@/features/account/hooks';
import { useCartActions } from '@/features/cart/hooks';
import { useProducts } from '@/features/catalog/hooks';
import { formatDateTime } from '@/lib/dates';
import { Panel } from './shared';

export default function ListsPage() {
  const { data = [], isLoading } = useLists();
  const { data: products } = useProducts({ size: 100 });
  const { addMany } = useCartActions();
  const qc = useQueryClient();
  const confirm = useConfirm();
  const remove = useMutation({
    mutationFn: accountApi.deleteList,
    onSuccess: () => qc.invalidateQueries({ queryKey: qk.lists }),
  });
  return (
    <Panel title="Shopping lists">
      {isLoading ? (
        <Skeleton className="h-32 rounded-2xl" />
      ) : data.length === 0 ? (
        <EmptyState title="No shopping lists yet.">
          Open your basket and choose “Save this basket as a shopping list” to reuse it later.
        </EmptyState>
      ) : (
        <ul className="space-y-3">
          {data.map((l) => (
            <li key={l.id} className="rounded-2xl border border-line p-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-forest">{l.name}</p>
                  <p className="text-xs text-muted">Saved {formatDateTime(l.createdAt)}</p>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={addMany.isPending}
                    onClick={() => addMany.mutate({ items: l.items, label: l.name })}
                  >
                    Add to basket
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={async () => {
                      if (
                        await confirm({
                          title: 'Delete this list?',
                          message: `“${l.name}” will be removed.`,
                          confirmLabel: 'Delete',
                          destructive: true,
                        })
                      )
                        remove.mutate(l.id);
                    }}
                  >
                    Delete
                  </Button>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted">
                {l.items
                  .map((i) => {
                    const p = products?.items.find((x) => x.id === i.productId);
                    return p ? `${p.name} × ${i.quantity}` : null;
                  })
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
