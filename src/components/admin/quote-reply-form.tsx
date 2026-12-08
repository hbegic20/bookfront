'use client';

import { useState, type FormEvent } from 'react';
import { replyToQuote } from '@/app/admin/[tenant]/quotes/actions';
import { Field, inputClass } from '@/components/booking/field';
import { parsePrice } from '@/lib/quote/price';

export function QuoteReplyForm({
  slug,
  id,
  services,
  serviceId,
  price,
  days,
  labels,
}: {
  slug: string;
  id: string;
  services: { id: string; name: string; days: number }[];
  serviceId: string | null;
  price: string;
  days: number | null;
  labels: { service: string; price: string; days: string; submit: string; invalid: string };
}) {
  const initial = services.find((s) => s.id === serviceId) ?? services[0];
  const [service, setService] = useState(initial?.id ?? '');
  const [dayCount, setDayCount] = useState(String(days ?? initial?.days ?? 1));
  const [invalid, setInvalid] = useState(false);

  function check(e: FormEvent<HTMLFormElement>) {
    const form = new FormData(e.currentTarget);
    const d = Number(form.get('days'));
    const ok = parsePrice(String(form.get('price') ?? '')) !== null && Number.isInteger(d) && d >= 1 && d <= 30;
    setInvalid(!ok);
    if (!ok) e.preventDefault();
  }

  return (
    <form action={replyToQuote} onSubmit={check} className="flex flex-col gap-4" noValidate>
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="id" value={id} />
      {invalid ? (
        <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium">
          {labels.invalid}
        </p>
      ) : null}
      <Field label={labels.service} htmlFor="serviceId">
        <select
          id="serviceId"
          name="serviceId"
          value={service}
          onChange={(e) => {
            setService(e.target.value);
            const next = services.find((s) => s.id === e.target.value);
            if (next) setDayCount(String(next.days));
          }}
          className={inputClass}
        >
          {services.map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-4">
        <Field label={labels.price} htmlFor="price">
          <input id="price" name="price" inputMode="decimal" defaultValue={price} className={inputClass} />
        </Field>
        <Field label={labels.days} htmlFor="days">
          <input
            id="days"
            name="days"
            type="number"
            min={1}
            max={30}
            value={dayCount}
            onChange={(e) => setDayCount(e.target.value)}
            className={inputClass}
          />
        </Field>
      </div>
      <button type="submit" className="min-h-12 rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg hover:bg-primary/90">
        {labels.submit}
      </button>
    </form>
  );
}
