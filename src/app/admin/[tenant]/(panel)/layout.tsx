import type { ReactNode } from 'react';
import { notFound, redirect } from 'next/navigation';
import { AdminShell } from '@/components/admin/admin-shell';
import { createSupabaseServerClient } from '@/lib/supabase/server';
import { getTenant } from '@/lib/tenant/get-tenant';
import { memberRole } from '@/lib/tenant/membership';

export const instant = false;

export default async function AdminPanelLayout({ children, params }: { children: ReactNode; params: Promise<{ tenant: string }> }) {
  const { tenant: slug } = await params;
  const tenant = await getTenant(slug);
  if (!tenant) notFound();

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/admin/${slug}/login`);

  const count = (table: 'bookings' | 'quote_requests', status: string) =>
    supabase.from(table).select('id', { count: 'exact', head: true }).eq('tenant_id', tenant.id).eq('status', status);
  const [role, pending, quotes] = await Promise.all([
    memberRole(supabase, tenant.id, user.id),
    count('bookings', 'pending'),
    tenant.config.features.quoteRequests ? count('quote_requests', 'new') : null,
  ]);
  if (!role) notFound();
  const pendingRequests = pending.count ?? 0;
  const newQuotes = quotes ? (quotes.count ?? 0) : null;

  return (
    <AdminShell
      slug={slug}
      config={tenant.config}
      userLabel={user.email || (user.phone ? `+${user.phone}` : '')}
      newQuotes={newQuotes}
      pendingRequests={pendingRequests}
      isOwner={role === 'owner'}
    >
      {children}
    </AdminShell>
  );
}
