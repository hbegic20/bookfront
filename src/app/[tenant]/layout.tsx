import type { CSSProperties, ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { RegisterServiceWorker } from '@/components/pwa/register-sw';
import { iconPath } from '@/lib/pwa/manifest';
import { getTenant } from '@/lib/tenant/get-tenant';
import { googleFontsHref, themeToCssVars } from '@/lib/theme/theme';

type Props = { params: Promise<{ tenant: string }> };

/**
 * Every public page of a tenant goes through this layout.
 * It applies the brand (CSS variables + fonts) once, so pages and components
 * never need to know which business they belong to. It also links the tenant's
 * own web app manifest, so each business installs as its own app.
 */
export default async function TenantLayout({ children, params }: Props & { children: ReactNode }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { theme } = tenant.config;
  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href={googleFontsHref(theme)} />
      <div style={themeToCssVars(theme) as CSSProperties} className="min-h-dvh bg-bg font-body text-fg">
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
  const { name, content } = tenant.config;
  return {
    title: name,
    description: content.subheadline,
    // Always the real path: it exists on the platform host and on custom domains.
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
