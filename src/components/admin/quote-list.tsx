import { getTranslations } from 'next-intl/server';
import { dateTools } from '@/app/admin/[tenant]/date-tools';
import type { QuoteRow } from '@/lib/admin/rows';
import type { Tenant } from '@/lib/tenant/get-tenant';
import { Panel, Row } from './dashboard-parts';

export async function QuoteList({ tenant, quotes, title, empty }: { tenant: Tenant; quotes: QuoteRow[]; title: string; empty: string }) {
  const [t, dates] = await Promise.all([
    getTranslations({ locale: tenant.config.defaultLocale, namespace: 'admin.dashboard' }),
    dateTools(tenant),
  ]);
  return (
    <Panel title={title} empty={empty}>
      {quotes.map((q) => (
        <Row
          key={q.id}
          href={`/admin/${tenant.slug}/quotes/${q.id}`}
          title={[q.customer, q.vehicle].filter(Boolean).join(' · ')}
          detail={[dates.stamp(q.createdAt), q.photos ? t('photos', { count: q.photos }) : '', q.message].filter(Boolean).join(' · ')}
          phone={q.phone}
          callLabel={t('call', { name: q.customer })}
        />
      ))}
    </Panel>
  );
}
