import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { signOut } from '@/app/admin/login/actions';
import { LogoMark } from '@/components/brand/logo-mark';
import { AdminMenu } from './admin-menu';
import { AdminNav } from './admin-nav';
import type { TenantConfig } from '@/lib/tenant/schema';
import { SubmitButton } from '@/components/admin/submit-button';

export async function AdminShell({
  slug,
  config,
  userLabel,
  newQuotes,
  pendingRequests,
  isOwner,
  children,
}: {
  pendingRequests: number;
  isOwner: boolean;
  newQuotes: number | null;
  slug: string;
  config: TenantConfig;
  userLabel: string;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale: config.defaultLocale, namespace: 'admin.nav' });
  const attention = pendingRequests + (newQuotes ?? 0);
  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="sticky top-0 z-40 bg-ink text-on-ink md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col">
        <AdminMenu
          brand={
            <>
              <LogoMark config={config} tone="onInk" size={36} />
              <div className="min-w-0">
                <p className="truncate font-heading font-bold text-bg">{config.name}</p>
                <p className="text-[13px]">admin</p>
              </div>
            </>
          }
          openLabel={attention > 0 ? t('openMenuCount', { count: attention }) : t('openMenu')}
          closeLabel={t('closeMenu')}
          count={attention}
        >
          <nav aria-label={t('menu')} className="px-2 py-3 md:flex-1 md:px-3 md:py-0">
            <AdminNav
              items={[
                { href: `/admin/${slug}`, label: t('overview'), icon: 'overview', match: 'exact' },
                { href: `/admin/${slug}/calendar`, label: t('calendar'), icon: 'calendar', match: 'prefix', also: [`/admin/${slug}/bookings`] },
                { href: `/admin/${slug}/requests`, label: t('requests'), icon: 'requests', match: 'prefix', badge: pendingRequests },
                ...(newQuotes === null
                  ? []
                  : [{ href: `/admin/${slug}/quotes`, label: t('quotes'), icon: 'quotes' as const, match: 'prefix' as const, badge: newQuotes }]),
                ...(isOwner
                  ? [
                      { href: `/admin/${slug}/content`, label: t('content'), icon: 'content' as const, match: 'prefix' as const },
                      { href: `/admin/${slug}/gallery`, label: t('gallery'), icon: 'gallery' as const, match: 'prefix' as const },
                      { href: `/admin/${slug}/videos`, label: t('videos'), icon: 'videos' as const, match: 'prefix' as const },
                      { href: `/admin/${slug}/brand`, label: t('brand'), icon: 'brand' as const, match: 'prefix' as const },
                      { href: `/admin/${slug}/team`, label: t('team'), icon: 'team' as const, match: 'prefix' as const },
                    ]
                  : []),
              ]}
              publicHref={`/${slug}`}
              publicLabel={t('publicSite')}
            />
          </nav>
          <div className="border-t border-on-ink/20 px-5 py-4 text-[13px]">
            <p className="truncate">{userLabel}</p>
            <form action={signOut}>
              <input type="hidden" name="slug" value={slug} />
              <SubmitButton className="mt-1 min-h-11 font-semibold text-bg underline-offset-4 hover:underline">
                {t('signOut')}
              </SubmitButton>
            </form>
          </div>
        </AdminMenu>
      </aside>
      <main className="min-w-0 flex-1 bg-bg">{children}</main>
    </div>
  );
}
