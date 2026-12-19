import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '@/api/endpoints';
import { qk } from '@/api/queryKeys';
import type { NotificationPreferences } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { Checkbox } from '@/components/ui/Field';
import { Skeleton } from '@/components/ui/Skeleton';
import { useToast } from '@/components/ui/Toast';
import { useNotificationPrefs } from '@/features/account/hooks';
import { Panel } from './shared';

export default function NotificationsPage() {
  const { data } = useNotificationPrefs();
  if (!data) return <Skeleton className="h-64 rounded-3xl" />;
  return <PreferencesForm initial={data} />;
}

function PreferencesForm({ initial }: { initial: NotificationPreferences }) {
  const [prefs, setPrefs] = useState(initial);
  const qc = useQueryClient();
  const toast = useToast();
  const save = useMutation({
    mutationFn: accountApi.saveNotifications,
    onSuccess: (p) => {
      qc.setQueryData(qk.notifications, p);
      toast('Preferences saved');
    },
  });
  return (
    <Panel title="Notification preferences">
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate(prefs);
        }}
      >
        <Checkbox
          label="Order updates"
          description="Confirmation, packing, out-for-delivery and delivered."
          checked={prefs.orderUpdates}
          onChange={(e) => setPrefs({ ...prefs, orderUpdates: e.target.checked })}
        />
        <Checkbox
          label="Offers and seasonal picks"
          description="Occasional emails about what's fresh and new."
          checked={prefs.offers}
          onChange={(e) => setPrefs({ ...prefs, offers: e.target.checked })}
        />
        <Checkbox
          label="Harvest notes"
          description="Stories and updates from our farms."
          checked={prefs.harvestNotes}
          onChange={(e) => setPrefs({ ...prefs, harvestNotes: e.target.checked })}
        />
        <Button type="submit" loading={save.isPending}>
          Save preferences
        </Button>
        <p className="text-sm text-muted">
          Email is the first channel. SMS and WhatsApp will be offered only with your explicit consent.
        </p>
      </form>
    </Panel>
  );
}
