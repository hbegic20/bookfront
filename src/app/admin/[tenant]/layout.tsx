import type { CSSProperties, ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound, redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { RegisterServiceWorker } from '@/components/pwa/register-sw';
import { iconPath, iconVersion } from '@/lib/pwa/manifest';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';
import { googleFontsHref, themeToCssVars } from '@/lib/theme/theme';

type Props = { params: Promise<{ tenant: string }> };

export const instant = false;

export default async function AdminLayout({ children, params }: Props & { children: ReactNode }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/admin/login?next=${encodeURIComponent(`/admin/${slug}`)}`);

  const { data: membership } = await supabase
    .from('tenant_members')
    .select('role')
    .eq('tenant_id', tenant.id)
    .eq('user_id', user.id)
    .maybeSingle();
  if (!membership) notFound();

  const pendingRequests =
    (
      await supabase
        .from('bookings')
        .select('id', { count: 'exact', head: true })
        .eq('tenant_id', tenant.id)
        .eq('status', 'pending')
    ).count ?? 0;

  const newQuotes = tenant.config.features.quoteRequests
    ? ((
        await supabase
          .from('quote_requests')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', tenant.id)
          .eq('status', 'new')
      ).count ?? 0)
    : null;

  return (
    <>
      <link rel="stylesheet" href={googleFontsHref(tenant.config.theme)} />
      <div style={themeToCssVars(tenant.config.theme) as CSSProperties} className="min-h-dvh bg-bg font-body text-fg">
        <AdminShell
          slug={slug}
          config={tenant.config}
          userEmail={user.email ?? ''}
          newQuotes={newQuotes}
          pendingRequests={pendingRequests}
          isOwner={membership.role === 'owner'}
        >
          {children}
        </AdminShell>
      </div>
      <RegisterServiceWorker />
    </>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return {};
  const title = `${tenant.config.name} admin`;
  return {
    title,
    robots: { index: false, follow: false },
    manifest: `/admin/${slug}/manifest.webmanifest`,
    icons: {
      icon: [{ url: iconPath(slug, 'admin', 192, false, iconVersion(tenant.config)), sizes: '192x192', type: 'image/png' }],
      apple: [{ url: iconPath(slug, 'admin', 180, false, iconVersion(tenant.config)), sizes: '180x180' }],
    },
    appleWebApp: { capable: true, title, statusBarStyle: 'default' },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  return { themeColor: tenant?.config.theme.colors.bg ?? '#ffffff', width: 'device-width', initialScale: 1 };
}
