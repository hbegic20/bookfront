import type { ReactNode } from 'react';
import { getTranslations } from 'next-intl/server';
import { signOut } from '@/app/admin/login/actions';
import { LogoMark } from '@/components/brand/logo-mark';
import type { TenantConfig } from '@/lib/tenant/schema';

export async function AdminShell({
  slug,
  config,
  userEmail,
  children,
}: {
  slug: string;
  config: TenantConfig;
  userEmail: string;
  children: ReactNode;
}) {
  const t = await getTranslations({ locale: config.defaultLocale, namespace: 'admin.nav' });
  const items = [{ href: `/admin/${slug}`, label: t('overview'), active: true }];

  return (
    <div className="flex min-h-dvh flex-col md:flex-row">
      <aside className="bg-ink text-on-ink md:sticky md:top-0 md:flex md:h-dvh md:w-64 md:shrink-0 md:flex-col">
        <div className="flex items-center gap-3 px-4 py-4 md:px-5 md:py-6">
          <LogoMark config={config} tone="onInk" size={36} />
          <div className="min-w-0">
            <p className="truncate font-heading font-bold text-bg">{config.name}</p>
            <p className="text-[13px]">admin</p>
          </div>
        </div>
        <nav aria-label={t('menu')} className="px-2 pb-3 md:flex-1 md:px-3">
          <ul className="flex gap-1 overflow-x-auto md:flex-col">
            {items.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-current={item.active ? 'page' : undefined}
                  className={`flex min-h-11 items-center gap-3 rounded-brand px-3 font-medium whitespace-nowrap ${
                    item.active ? 'bg-primary text-primary-fg' : 'hover:bg-bg/10 hover:text-bg'
                  }`}
                >
                  {item.label}
                </a>
              </li>
            ))}
            <li>
              <a
                href={`/${slug}`}
                target="_blank"
                rel="noopener"
                className="flex min-h-11 items-center rounded-brand px-3 font-medium whitespace-nowrap hover:bg-bg/10 hover:text-bg"
              >
                {t('publicSite')} ↗
              </a>
            </li>
          </ul>
        </nav>
        <div className="hidden border-t border-on-ink/20 px-5 py-4 text-[13px] md:block">
          <p className="truncate">{userEmail}</p>
          <form action={signOut}>
            <button type="submit" className="mt-1 min-h-11 font-semibold text-bg underline-offset-4 hover:underline">
              {t('signOut')}
            </button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 flex-1 bg-bg">{children}</main>
      <form action={signOut} className="border-t border-border bg-bg px-4 py-3 md:hidden">
        <span className="mr-3 text-[13px] text-muted">{userEmail}</span>
        <button type="submit" className="min-h-11 font-semibold text-primary underline-offset-4 hover:underline">
          {t('signOut')}
        </button>
      </form>
    </div>
  );
}
