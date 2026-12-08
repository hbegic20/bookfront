import { notFound } from 'next/navigation';
import { SiteHeader } from '@/components/layout/site-header';
import { sectionRegistry } from '@/components/sections/registry';
import { getBasePath } from '@/lib/tenant/base-path';
import { getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function TenantHome({ params }: { params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();
  const basePath = await getBasePath(slug);
  const { sections, features } = tenant.config;

  return (
    <>
      <SiteHeader config={tenant.config} basePath={basePath} />
      <main>
        {sections
          .filter((id) => id !== 'gallery' || features.gallery)
          .map((id) => {
            const Section = sectionRegistry[id];
            return Section ? <Section key={id} tenant={tenant} basePath={basePath} /> : null;
          })}
      </main>
    </>
  );
}
