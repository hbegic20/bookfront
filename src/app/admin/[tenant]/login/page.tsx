import { notFound } from 'next/navigation';
import { LoginCard } from '@/components/admin/login-card';
import { safeAdminPath } from '@/lib/admin/safe-next';
import { getTenant } from '@/lib/tenant/get-tenant';

export const instant = false;

export default async function TenantLoginPage({
  params,
  searchParams,
}: {
  params: Promise<{ tenant: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ tenant: slug }, { next }] = await Promise.all([params, searchParams]);
  const tenant = await getTenant(slug);
  if (!tenant) notFound();
  return <LoginCard next={safeAdminPath(next ?? `/admin/${slug}`)} locale={tenant.config.defaultLocale} heading={tenant.config.name} />;
}
