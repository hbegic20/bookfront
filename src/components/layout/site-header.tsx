import { getTranslations } from 'next-intl/server';
import { LogoMark } from '@/components/brand/logo-mark';
import { ButtonLink } from '@/components/ui/button-link';
import { bookLabelKey, linkableSections } from '@/lib/tenant/display';
import type { TenantConfig } from '@/lib/tenant/schema';

export async function SiteHeader({ config, basePath }: { config: TenantConfig; basePath: string }) {
  const locale = config.defaultLocale;
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const tSections = await getTranslations({ locale, namespace: 'sections' });

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-6 px-6">
        <a href={basePath || '/'} className="flex min-h-11 items-center gap-3 font-heading text-lg font-bold text-fg">
          <LogoMark config={config} size={36} />
          <span>{config.name}</span>
        </a>
        <nav aria-label={tNav('menu')} className="hidden md:block">
          <ul className="flex gap-6 text-[15px]">
            {linkableSections(config).map((s) => (
              <li key={s}>
                <a href={`#${s}`} className="inline-flex min-h-11 items-center text-fg hover:text-primary">
                  {tSections(s)}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <ButtonLink href={`${basePath}/book`} className="shrink-0">
          {tNav(bookLabelKey(config.booking.mode))}
        </ButtonLink>
      </div>
    </header>
  );
}
