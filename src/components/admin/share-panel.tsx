import { CopyButton } from '@/components/admin/copy-button';
import { shareLinks } from '@/lib/quote/share';

const shareButton =
  'inline-flex min-h-11 items-center justify-center rounded-brand border border-primary px-4 font-semibold text-primary hover:bg-primary-soft';

export function SharePanel({
  title,
  text,
  phone,
  labels,
}: {
  title: string;
  text: string;
  phone: string;
  labels: { viber: string; whatsapp: string; sms: string; copy: string; copied: string };
}) {
  const links = shareLinks(phone, text);
  return (
    <section className="flex flex-col gap-3 rounded-brand border-2 border-primary p-5">
      <p className="font-semibold">{title}</p>
      <p className="rounded-brand bg-surface p-3 text-sm break-words">{text}</p>
      <div className="flex flex-wrap gap-2">
        <a href={links.viber} className={shareButton}>
          {labels.viber}
        </a>
        <a href={links.whatsapp} target="_blank" rel="noopener" className={shareButton}>
          {labels.whatsapp}
        </a>
        <a href={links.sms} className={shareButton}>
          {labels.sms}
        </a>
        <CopyButton text={text} label={labels.copy} doneLabel={labels.copied} className={shareButton} />
      </div>
    </section>
  );
}
