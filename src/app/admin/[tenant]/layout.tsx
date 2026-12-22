import type { CSSProperties, ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { RegisterServiceWorker } from '@/components/pwa/register-sw';
import { iconPath, iconVersion } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';
import { googleFontsHref, themeToCssVars } from '@/lib/theme/theme';

type Props = { params: Promise<{ tenant: string }> };

export const instant = false;

export default async function AdminTenantLayout({ children, params }: Props & { children: ReactNode }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  return (
    <>
      <link rel="stylesheet" href={googleFontsHref(tenant.config.theme)} />
      <div style={themeToCssVars(tenant.config.theme) as CSSProperties} className="min-h-dvh bg-bg font-body text-fg">
        {children}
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
