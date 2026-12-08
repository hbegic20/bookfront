import type { Metadata } from 'next';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { LoginForm } from '@/components/admin/login-form';
import { safeAdminPath } from '@/lib/admin/safe-next';

export const instant = false;

const LOCALE = 'bs';

export const metadata: Metadata = { title: 'Admin', robots: { index: false, follow: false } };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string; error?: string }> }) {
  const { next, error } = await searchParams;
  const [t, messages] = await Promise.all([
    getTranslations({ locale: LOCALE, namespace: 'admin.login' }),
    getMessages({ locale: LOCALE }),
  ]);

  return (
    <main className="flex min-h-dvh flex-1 items-start justify-center bg-surface px-4 py-12 md:items-center">
      <div className="w-full max-w-md rounded-brand border border-border bg-bg p-6 md:p-8">
        <h1 className="mb-5 text-[26px] leading-tight font-bold">{t('title')}</h1>
        <NextIntlClientProvider locale={LOCALE} messages={{ admin: { login: (messages.admin as { login: object }).login } }}>
          <LoginForm next={safeAdminPath(next)} linkFailed={error === 'link'} />
        </NextIntlClientProvider>
      </div>
    </main>
  );
}
