import type { CSSProperties, ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';
import { SiteFooter } from '@/components/layout/site-footer';
import { RegisterServiceWorker } from '@/components/pwa/register-sw';
import { iconPath } from '@/lib/pwa/manifest';
import { getTenant, getWorkingHours } from '@/lib/tenant/get-tenant';
import { tenantBasePath } from '@/lib/tenant/resolve';
import { googleFontsHref, themeToCssVars } from '@/lib/theme/theme';

type Props = { params: Promise<{ tenant: string }> };

const PLATFORM_HOSTS = (process.env.PLATFORM_HOSTS ?? '').split(',').filter(Boolean);

export default async function TenantLayout({ children, params }: Props & { children: ReactNode }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { theme, timezone } = tenant.config;
  const [hours, host] = await Promise.all([getWorkingHours(tenant.id), headers().then((h) => h.get('host'))]);
  const basePath = tenantBasePath(host, slug, PLATFORM_HOSTS);
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: timezone }).format(new Date()));

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href={googleFontsHref(theme)} />
      <div style={themeToCssVars(theme) as CSSProperties} className="flex min-h-dvh flex-col bg-bg font-body text-fg">
        <div className="flex-1">{children}</div>
        <SiteFooter config={tenant.config} basePath={basePath} hours={hours} year={year} />
      </div>
      <RegisterServiceWorker />
    </>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return {};
  const { name, content } = tenant.config;
  return {
    title: name,
    description: content.subheadline,
    manifest: `/${slug}/manifest.webmanifest`,
    icons: {
      icon: [{ url: iconPath(slug, 'public', 192), sizes: '192x192', type: 'image/png' }],
      apple: [{ url: iconPath(slug, 'public', 180), sizes: '180x180' }],
    },
    appleWebApp: { capable: true, title: name, statusBarStyle: 'default' },
  };
}

export async function generateViewport({ params }: Props): Promise<Viewport> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  return {
    themeColor: tenant?.config.theme.colors.bg ?? '#ffffff',
    colorScheme: tenant?.config.theme.mode ?? 'light',
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
  };
}
