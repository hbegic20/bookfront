import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { QuoteList } from '@/components/admin/quote-list';
import { pageTitle } from '@/components/ui/styles';
import { toQuoteRow } from '@/lib/admin/rows';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';
import Link from 'next/link';

export const instant = false;

const TABS = ['new', 'quoted', 'accepted', 'declined'] as const;
type Tab = (typeof TABS)[number];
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

  const t = await getTranslations({ locale: tenant.config.defaultLocale, namespace: 'admin.quotes' });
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
    <div className="flex max-w-4xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <h1 className={pageTitle}>{t('title')}</h1>
      <nav aria-label={t('title')}>
        <ul className="flex gap-2 overflow-x-auto">
          {TABS.map((tab) => (
            <li key={tab}>
              <Link
                href={`/admin/${slug}/quotes${tab === 'new' ? '' : `?status=${tab}`}`}
                aria-current={tab === status ? 'page' : undefined}
                className={`inline-flex min-h-11 items-center rounded-full border px-4 font-semibold whitespace-nowrap ${
                  tab === status ? 'border-primary bg-primary text-primary-fg' : 'border-border text-fg hover:border-primary'
                }`}
              >
                {t(`tabs.${tab}`)}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <QuoteList tenant={tenant} quotes={(data ?? []).map(toQuoteRow)} title="" empty={t('empty')} />
    </div>
  );
}
