import type { Metadata } from 'next';
import { LoginCard } from '@/components/admin/login-card';
import { safeAdminPath } from '@/lib/admin/safe-next';

export const instant = false;

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  return <LoginCard next={safeAdminPath(next)} locale="bs" />;
}
