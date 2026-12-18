import { notFound } from 'next/navigation';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { TeamManager } from '@/components/admin/team-manager';
import { pageTitle } from '@/components/ui/styles';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';
import { memberRole } from '@/lib/tenant/membership';
import { loadTeam } from './data';

export const instant = false;

export default async function TeamPage({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || (await memberRole(supabase, tenant.id, user.id)) !== 'owner') notFound();

  const locale = tenant.config.defaultLocale;
  const [t, messages, members] = await Promise.all([
    getTranslations({ locale, namespace: 'admin.team' }),
    getMessages({ locale }),
    loadTeam(tenant.id),
  ]);

  return (
    <div className="flex max-w-3xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div>
        <h1 className={pageTitle}>{t('title')}</h1>
        <p className="mt-2 max-w-2xl text-muted">{t('intro')}</p>
      </div>
      <NextIntlClientProvider locale={locale} messages={{ admin: { team: (messages.admin as { team: object }).team } }}>
        <TeamManager slug={slug} members={members} selfId={user.id} />
      </NextIntlClientProvider>
    </div>
  );
}
