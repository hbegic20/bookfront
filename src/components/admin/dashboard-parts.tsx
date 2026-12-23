import type { ReactNode } from 'react';
import { telHref } from '@/lib/tenant/display';
import Link from 'next/link';
import { LinkPending } from './link-pending';

export function KpiCard({ value, label, highlight = false }: { value: number; label: string; highlight?: boolean }) {
  return (
    <div className={`rounded-brand p-5 ${highlight ? 'bg-primary text-primary-fg' : 'bg-surface text-fg'}`}>
      <p className="text-[34px] leading-none font-bold tabular-nums">{value}</p>
      <p className={`mt-2 text-[15px] ${highlight ? '' : 'text-muted'}`}>{label}</p>
    </div>
  );
}

export function Panel({ title, empty, children }: { title: ReactNode; empty: string; children: ReactNode[] }) {
  return (
    <section>
      {title ? <h2 className="mb-3 text-lg font-semibold">{title}</h2> : null}
      {children.length === 0 ? (
        <p className="rounded-brand border border-dashed border-border px-4 py-6 text-center text-muted">{empty}</p>
      ) : (
        <ul className="divide-y divide-border rounded-brand border border-border">{children}</ul>
      )}
    </section>
  );
}

export function Row({
  lead,
  title,
  detail,
  badge,
  phone,
  callLabel,
  href,
}: {
  href?: string;
  lead?: string;
  title: string;
  detail: string;
  badge?: ReactNode;
  phone: string;
  callLabel: string;
}) {
  return (
    <li className="flex items-center gap-3 px-4 py-3">
      {lead ? <span className="w-12 shrink-0 font-bold tabular-nums">{lead}</span> : null}
      <div className="min-w-0 flex-1">
        {href ? (
          <Link href={href} className="relative block truncate font-semibold underline-offset-4 hover:text-primary hover:underline">
            {title}
            <LinkPending />
          </Link>
        ) : (
          <p className="truncate font-semibold">{title}</p>
        )}
        <p className="truncate text-sm text-muted">{detail}</p>
      </div>
      {badge}
      {phone ? (
        <a
          href={telHref(phone)}
          aria-label={callLabel}
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-brand border border-border text-primary hover:border-primary"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z" />
          </svg>
        </a>
      ) : null}
    </li>
  );
}
