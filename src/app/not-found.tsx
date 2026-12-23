import { getTranslations } from 'next-intl/server';
import { ButtonLink } from '@/components/ui/button-link';

export default async function NotFound() {
  const t = await getTranslations({ locale: 'bs', namespace: 'notFound' });
  return (
    <main className="relative isolate flex flex-1 items-center justify-center overflow-hidden bg-bg px-6 py-20 text-center text-fg">
      <div aria-hidden="true" className="drift pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[32rem] -translate-1/2 rounded-full bg-primary/10 blur-3xl" />
      <div className="max-w-md">
        <p aria-hidden="true" className="hero-in mb-4 font-heading text-[clamp(6rem,26vw,11rem)] leading-none font-black tracking-tight text-primary">
          404
        </p>
        <h1 className="mb-3 text-3xl font-bold">{t('platformTitle')}</h1>
        <p className="mb-8 text-muted">{t('platformBody')}</p>
        <ButtonLink href="/">{t('home')}</ButtonLink>
      </div>
    </main>
  );
}
