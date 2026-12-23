import { redirect } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { signOut } from './login/actions';
import { getAdminSession } from '@/lib/admin/session';
import Link from 'next/link';
import { SubmitButton } from '@/components/admin/submit-button';

export const instant = false;

export default async function AdminIndex() {
  const { supabase, user } = await getAdminSession();
  if (!user) redirect('/admin/login');

  const { data } = await supabase.from('tenant_members').select('tenants(slug, config)').eq('user_id', user.id);
  const tenants = (data ?? [])
    .map((m) => m.tenants as unknown as { slug: string; config: { name: string } } | null)
    .filter((x): x is { slug: string; config: { name: string } } => Boolean(x));
  if (tenants.length === 1) redirect(`/admin/${tenants[0]!.slug}`);

  const t = await getTranslations({ locale: 'bs', namespace: 'admin' });
  return (
    <main className="flex min-h-dvh flex-1 items-start justify-center bg-surface px-4 py-12">
      <div className="w-full max-w-md rounded-brand border border-border bg-bg p-6">
        <h1 className="mb-5 text-2xl font-bold">{tenants.length ? t('login.chooseTenant') : t('login.noAccess')}</h1>
        <ul className="flex flex-col gap-2">
          {tenants.map((tenant) => (
            <li key={tenant.slug}>
              <Link
                href={`/admin/${tenant.slug}`}
                className="flex min-h-12 items-center rounded-brand border border-border px-4 font-semibold hover:border-primary"
              >
                {tenant.config.name}
              </Link>
            </li>
          ))}
        </ul>
        <form action={signOut} className="mt-6">
          <SubmitButton className="min-h-11 font-semibold text-primary underline-offset-4 hover:underline">
            {t('nav.signOut')}
          </SubmitButton>
        </form>
      </div>
    </main>
  );
}
