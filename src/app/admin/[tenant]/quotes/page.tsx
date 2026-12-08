import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Panel, Row } from '@/components/admin/dashboard-parts';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';
import { dateTools } from '../date-tools';

export const instant = false;

const TABS = ['new', 'quoted', 'accepted', 'declined'] as const;
type Tab = (typeof TABS)[number];
type Joined<T> = T | T[] | null;
const one = <T,>(v: Joined<T>): T | null => (Array.isArray(v) ? (v[0] ?? null) : v);

export default async function QuotesPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  const [{ tenant: slug }, { status: statusParam }] = await Promise.all([params, searchParams]);
  const tenant = await getTenant(slug);
  if (!tenant || !tenant.config.features.quoteRequests) notFound();
  const status: Tab = TABS.includes(statusParam as Tab) ? (statusParam as Tab) : 'new';

  const locale = tenant.config.defaultLocale;
  const [t, tDash, dates] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.quotes' }),
    getTranslations({ locale, namespace: 'admin.dashboard' }),
    dateTools(tenant),
  ]);
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase
    .from('quote_requests')
    .select('id, created_at, vehicle, message, photo_paths, customers(name, phone)')
    .eq('tenant_id', tenant.id)
    .eq('status', status)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;

  return (
    <div className="mx-auto flex max-w-4xl flex-col gap-6 px-4 py-6 md:px-8 md:py-10">
      <h1 className="text-[32px] leading-tight font-bold">{t('title')}</h1>
      <nav aria-label={t('title')}>
        <ul className="flex gap-2 overflow-x-auto">
          {TABS.map((tab) => (
            <li key={tab}>
              <a
                href={`/admin/${slug}/quotes${tab === 'new' ? '' : `?status=${tab}`}`}
                aria-current={tab === status ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 font-semibold whitespace-nowrap ${
                  tab === status ? 'border-primary bg-primary text-primary-fg' : 'border-border text-fg hover:border-primary'
                }`}
              >
                {t(`tabs.${tab}`)}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Panel title="" empty={t('empty')}>
        {(data ?? []).map((q) => {
          const c = one(q.customers as Joined<{ name: string; phone: string }>);
          return (
            <Row
              key={q.id}
              href={`/admin/${slug}/quotes/${q.id}`}
              title={`${c?.name ?? ''}${q.vehicle ? ` · ${q.vehicle}` : ''}`}
              detail={[dates.stamp(q.created_at), q.photo_paths?.length ? tDash('photos', { count: q.photo_paths.length }) : '', q.message]
                .filter(Boolean)
                .join(' · ')}
              phone={c?.phone ?? ''}
              callLabel={tDash('call', { name: c?.name ?? '' })}
            />
          );
        })}
      </Panel>
    </div>
  );
}
