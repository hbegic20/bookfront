import { getTranslations } from 'next-intl/server';
import { CopyButton } from '@/components/admin/copy-button';
import { shareLinks } from '@/lib/quote/share';

const shareButton =
  'inline-flex min-h-11 items-center justify-center rounded-brand border border-primary px-4 font-semibold text-primary hover:bg-primary-soft';

export async function SharePanel({ title, text, phone, locale }: { title: string; text: string; phone: string; locale: string }) {
  const t = await getTranslations({ locale, namespace: 'admin.booking' });
  const links = shareLinks(phone, text);
  return (
    <section className="flex flex-col gap-3 rounded-brand border-2 border-primary p-5">
      <p className="font-semibold">{title}</p>
      <p className="rounded-brand bg-surface p-3 text-sm break-words">{text}</p>
      <div className="flex flex-wrap gap-2">
        <a href={links.viber} className={shareButton}>
          {t('viber')}
        </a>
        <a href={links.whatsapp} target="_blank" rel="noopener" className={shareButton}>
          {t('whatsapp')}
        </a>
        <a href={links.sms} className={shareButton}>
          {t('sms')}
        </a>
        <CopyButton text={text} label={t('copy')} doneLabel={t('copied')} className={shareButton} />
      </div>
    </section>
  );
}
