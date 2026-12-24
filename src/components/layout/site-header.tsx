import { getTranslations } from 'next-intl/server';
import { LogoMark } from '@/components/brand/logo-mark';
import { ButtonLink } from '@/components/ui/button-link';
import { MobileMenu } from './mobile-menu';
import { bookLabelKey, linkableSections } from '@/lib/tenant/display';
import type { SectionId, TenantConfig } from '@/lib/tenant/schema';

export async function SiteHeader({
  config,
  basePath,
  sections,
}: {
  config: TenantConfig;
  basePath: string;
  sections: SectionId[];
}) {
  const locale = config.defaultLocale;
  const tNav = await getTranslations({ locale, namespace: 'nav' });
  const tSections = await getTranslations({ locale, namespace: 'sections' });
  const links = linkableSections(sections).map((s) => ({ href: `#${s}`, label: tSections(s) }));

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-bg/95 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-3 px-4 md:gap-6 md:px-6">
        <a href={basePath || '/'} className="flex min-h-11 min-w-0 items-center gap-3 font-heading text-lg font-bold text-fg">
          <LogoMark config={config} size={36} />
          <span className="sr-only truncate sm:not-sr-only">{config.name}</span>
        </a>
        <nav aria-label={tNav('menu')} className="hidden md:block">
          <ul className="flex gap-6 text-[15px]">
            {links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="inline-flex min-h-11 items-center text-fg hover:text-primary">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex shrink-0 items-center gap-2">
          <span className="hidden md:block">
            <ButtonLink href={`${basePath}/book`} className="px-5">
              {tNav(bookLabelKey(config.booking.mode))}
            </ButtonLink>
          </span>
          <MobileMenu links={links} navLabel={tNav('menu')} openLabel={tNav('openMenu')} closeLabel={tNav('closeMenu')} />
        </div>
      </div>
    </header>
  );
}
