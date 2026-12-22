import { getTranslations } from 'next-intl/server';
import { redirect } from 'next/navigation';

export default async function Home() {
  const defaultTenant = process.env.DEFAULT_TENANT;
  if (defaultTenant) redirect(`/${defaultTenant}`);

  const t = await getTranslations({ locale: 'bs', namespace: 'platform' });
  return (
    <main className="flex flex-1 items-center justify-center bg-bg px-6 py-20 text-fg">
      <div className="max-w-md">
        <h1 className="mb-3 text-3xl font-bold">{t('title')}</h1>
        <p className="text-muted">{t('body')}</p>
      </div>
    </main>
  );
}
