import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import { LoginForm } from '@/components/admin/login-form';

export async function LoginCard({ next, locale, heading }: { next: string; locale: string; heading?: string }) {
  const [t, messages] = await Promise.all([getTranslations({ locale, namespace: 'admin.login' }), getMessages({ locale })]);

  return (
    <main className="flex min-h-dvh flex-1 items-start justify-center bg-surface px-4 py-12 md:items-center">
      <div className="w-full max-w-md rounded-brand border border-border bg-bg p-6 md:p-8">
        {heading ? <p className="mb-1 font-semibold text-primary">{heading}</p> : null}
        <h1 className="mb-5 text-[26px] leading-tight font-bold">{t('title')}</h1>
        <NextIntlClientProvider locale={locale} messages={{ admin: { login: (messages.admin as { login: object }).login } }}>
          <LoginForm next={next} />
        </NextIntlClientProvider>
      </div>
    </main>
  );
}
