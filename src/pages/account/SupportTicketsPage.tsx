import { useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { engagementApi } from '@/api/endpoints';
import { ApiError } from '@/api/errors';
import { qk } from '@/api/queryKeys';
import { Button } from '@/components/ui/Button';
import { SelectField, TextAreaField, TextField } from '@/components/ui/Field';
import { Notice } from '@/components/ui/Notice';
import { useTickets } from '@/features/account/hooks';
import { formatDateTime } from '@/lib/dates';
import { Panel } from './shared';

const TOPICS = ['Product quality', 'Order and delivery', 'Daily Basket', 'Account help', 'Other'];

export default function SupportTicketsPage() {
  const [params] = useSearchParams();
  const { data: tickets = [] } = useTickets();
  const qc = useQueryClient();
  const [form, setForm] = useState({
    topic: params.get('order') ? 'Order and delivery' : TOPICS[0]!,
    orderNumber: params.get('order') ?? '',
    message: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const create = useMutation({
    mutationFn: () => engagementApi.createTicket(form),
    onSuccess: () => {
      setForm({ topic: TOPICS[0]!, orderNumber: '', message: '' });
      setErrors({});
      qc.invalidateQueries({ queryKey: qk.tickets });
    },
    onError: (e) => setErrors(ApiError.is(e) ? e.fieldErrors : {}),
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    create.mutate();
  };
  return (
    <div className="space-y-6">
      <Panel title="How can we help?">
        <form onSubmit={submit} noValidate className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <SelectField
              label="Topic"
              value={form.topic}
              onChange={(e) => setForm({ ...form, topic: e.target.value })}
              error={errors.topic}
            >
              {TOPICS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </SelectField>
            <TextField
              label="Order number (optional)"
              value={form.orderNumber}
              onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
            />
          </div>
          <TextAreaField
            label="Describe your question"
            required
            value={form.message}
            maxLength={2000}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            error={errors.message}
          />
          <Button type="submit" loading={create.isPending}>
            Send request
          </Button>
          {create.isSuccess && (
            <Notice tone="success">
              Request {create.data.reference} received. In this preview it is saved in your browser; once
              support launches our team will reply here.
            </Notice>
          )}
        </form>
      </Panel>
      {tickets.length > 0 && (
        <Panel title="Your requests">
          <ul className="divide-y divide-line">
            {tickets.map((t) => (
              <li key={t.id} className="py-3">
                <p className="flex flex-wrap items-center gap-2 font-semibold text-forest">
                  {t.reference} · {t.topic}
                  <span className="rounded-full bg-cream px-2 py-0.5 text-xs">
                    {t.status === 'OPEN' ? 'Open' : t.status === 'IN_PROGRESS' ? 'In progress' : 'Resolved'}
                  </span>
                </p>
                <p className="mt-1 text-sm text-muted">{t.message}</p>
                <p className="mt-1 text-xs text-muted">
                  {formatDateTime(t.createdAt)}
                  {t.orderNumber && ` · Order ${t.orderNumber}`}
                </p>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}
