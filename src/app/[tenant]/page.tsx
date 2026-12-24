import { notFound } from 'next/navigation';
import { MobileActionBar } from '@/components/layout/mobile-action-bar';
import { SiteHeader } from '@/components/layout/site-header';
import { sectionRegistry } from '@/components/sections/registry';
import { getBasePath } from '@/lib/tenant/base-path';
import { getShownSections, getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function TenantHome({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();
  const [basePath, sections] = await Promise.all([getBasePath(slug), getShownSections(tenant)]);

  return (
    <>
      <SiteHeader config={tenant.config} basePath={basePath} sections={sections} />
      <main>
        {sections.map((id) => {
          const Section = sectionRegistry[id];
          return Section ? <Section key={id} tenant={tenant} basePath={basePath} /> : null;
        })}
      </main>
      <MobileActionBar config={tenant.config} basePath={basePath} />
    </>
  );
}
