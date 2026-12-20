import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { accountApi } from '@/api/endpoints';
import { ApiError, errorMessage } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import type { Session, User } from '@/api/types';
import { Button } from '@/components/ui/Button';
import { useConfirm } from '@/components/ui/ConfirmDialog';
import { SelectField, TextField } from '@/components/ui/Field';
import { useToast } from '@/components/ui/Toast';
import { useSession } from '@/features/auth/hooks';
import { Panel } from './shared';

export default function ProfilePage() {
  const { data: session } = useSession();
  const user = session!.user;
  const [form, setForm] = useState({ name: user.name, phone: user.phone ?? '', language: user.language });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const qc = useQueryClient();
  const toast = useToast();
  const confirm = useConfirm();
  const navigate = useNavigate();

  const save = useMutation({
    mutationFn: () => accountApi.updateMe({ name: form.name, phone: form.phone, language: form.language }),
    onSuccess: (u: User) => {
      qc.setQueryData<Session | null>(qk.session, (s) => (s ? { ...s, user: u } : s));
      setErrors({});
      toast('Profile saved');
    },
    onError: (e) => setErrors(ApiError.is(e) ? e.fieldErrors : { name: errorMessage(e) }),
  });
  const del = useMutation({
    mutationFn: accountApi.deleteMe,
    onSuccess: () => {
      qc.clear();
      qc.setQueryData(qk.session, null);
      toast('Your account has been deleted', { tone: 'info' });
      navigate('/');
    },
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    save.mutate();
  };

  return (
    <div className="space-y-6">
      <Panel title="Personal information">
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <TextField
              label="Full name"
              autoComplete="name"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              error={errors.name}
            />
            <TextField
              label="Email"
              value={user.email}
              disabled
              hint="Contact support to change your email."
            />
            <TextField
              label="Mobile number"
              type="tel"
              inputMode="numeric"
              maxLength={10}
              autoComplete="tel-national"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              error={errors.phone}
            />
            <SelectField
              label="Preferred language"
              value={form.language}
              onChange={(e) => setForm({ ...form, language: e.target.value as User['language'] })}
            >
              <option>English</option>
              <option>हिन्दी</option>
              <option>मराठी</option>
            </SelectField>
          </div>
          <Button type="submit" loading={save.isPending}>
            Save profile
          </Button>
        </form>
      </Panel>
      <Panel title="Delete account">
        <p className="text-muted">
          This permanently removes your profile, addresses, lists and order history from FARMORA. Orders
          already out for delivery will still arrive.
        </p>
        <Button
          variant="danger"
          className="mt-4"
          loading={del.isPending}
          onClick={async () => {
            if (
              await confirm({
                title: 'Delete your account?',
                message:
                  'Your profile, saved addresses, shopping lists, repeat baskets and order history will be permanently removed.',
                confirmLabel: 'Delete my account',
                destructive: true,
              })
            )
              del.mutate();
          }}
        >
          Delete my account
        </Button>
      </Panel>
    </div>
  );
}
