import type { CSSProperties, ReactNode } from 'react';
import type { Metadata, Viewport } from 'next';
import { notFound } from 'next/navigation';
import { NotFoundProvider } from '@/components/layout/not-found-slot';
import { SiteFooter } from '@/components/layout/site-footer';
import { TenantNotFound } from '@/components/layout/tenant-not-found';
import { RegisterServiceWorker } from '@/components/pwa/register-sw';
import { iconPath, iconVersion } from '@/lib/pwa/manifest';
import { getShownSections, getTenant, getWorkingHours } from '@/lib/tenant/get-tenant';
import { getBasePath } from '@/lib/tenant/base-path';
import { requestOrigin } from '@/lib/request-origin';
import { googleFontsHref, themeToCssVars } from '@/lib/theme/theme';

type Props = { params: Promise<{ tenant: string }> };

export const instant = false;

export default async function TenantLayout({ children, params }: Props & { children: ReactNode }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const { theme, timezone } = tenant.config;
  const [hours, basePath, sections] = await Promise.all([getWorkingHours(tenant.id), getBasePath(slug), getShownSections(tenant)]);
  const year = Number(new Intl.DateTimeFormat('en', { year: 'numeric', timeZone: timezone }).format(new Date()));

  return (
    <>
      <link rel="preconnect" href="https://fonts.googleapis.com" />
      <link rel="stylesheet" href={googleFontsHref(theme)} />
      <div style={themeToCssVars(theme) as CSSProperties} className="flex min-h-dvh flex-col bg-bg font-body text-fg has-[#action-bar]:max-md:pb-[calc(3.5rem+env(safe-area-inset-bottom))]">
        <div className="flex-1">
          <NotFoundProvider page={<TenantNotFound config={tenant.config} basePath={basePath} sections={sections} />}>{children}</NotFoundProvider>
        </div>
        <SiteFooter config={tenant.config} basePath={basePath} sections={sections} hours={hours} year={year} />
      </div>
      <RegisterServiceWorker />
    </>
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) return {};
  const { name, content, defaultLocale } = tenant.config;
  const [basePath, origin] = await Promise.all([getBasePath(slug), requestOrigin()]);
  return {
    metadataBase: new URL(origin),
    title: name,
    description: content.subheadline,
    openGraph: {
      type: 'website',
      siteName: name,
      title: content.headline ? `${name} · ${content.headline}` : name,
      description: content.subheadline,
      url: basePath || '/',
      locale: defaultLocale === 'bs' ? 'bs_BA' : 'en_US',
    },
    twitter: { card: 'summary_large_image' },
    manifest: `/${slug}/manifest.webmanifest`,
    icons: {
      icon: [
        { url: iconPath(slug, 'public', 32, false, iconVersion(tenant.config)), sizes: '32x32', type: 'image/png' },
        { url: iconPath(slug, 'public', 192, false, iconVersion(tenant.config)), sizes: '192x192', type: 'image/png' },
      ],
      apple: [{ url: iconPath(slug, 'public', 180, false, iconVersion(tenant.config)), sizes: '180x180' }],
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
