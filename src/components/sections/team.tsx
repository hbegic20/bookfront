import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { monogram } from '@/lib/pwa/manifest';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getStaff } from '@/lib/tenant/get-tenant';
import { container, sectionTitle, sectionY, type SectionProps } from './types';

export async function Team({ tenant }: SectionProps) {
  const [tSections, staff] = await Promise.all([
    getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' }),
    getStaff(tenant.id),
  ]);
  if (staff.length === 0) return null;

  return (
    <section id="team" className={`${container} ${sectionY} scroll-mt-16`}>
      <h2 className={sectionTitle}>{tSections('team')}</h2>
      {staff.some((s) => s.photo_path) ? (
        <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(220px,1fr))]">
          {staff.map((s) => (
            <li key={s.id} className="reveal rounded-brand border border-border p-5">
              <div className="relative flex aspect-square items-center justify-center overflow-hidden rounded-brand bg-surface">
                {s.photo_path ? (
                  <Image src={publicStorageUrl('gallery', s.photo_path)} alt={s.name} fill sizes="240px" className="object-cover" />
                ) : (
                  <span aria-hidden="true" className="font-heading text-5xl font-bold text-primary">
                    {monogram(s.name)}
                  </span>
                )}
              </div>
              <h3 className="mt-4 text-[21px] leading-snug font-semibold">{s.name}</h3>
              {s.bio ? <p className="mt-1 text-muted">{s.bio}</p> : null}
            </li>
          ))}
        </ul>
      ) : (
        <ul className="mt-10 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
          {staff.map((s) => (
            <li key={s.id} className="reveal flex items-center gap-5 rounded-brand border border-border p-5">
              <span
                aria-hidden="true"
                className="flex size-16 shrink-0 items-center justify-center rounded-full bg-primary font-heading text-xl font-bold text-primary-fg"
              >
                {monogram(s.name)}
              </span>
              <div>
                <h3 className="text-[19px] leading-snug font-semibold">{s.name}</h3>
                {s.bio ? <p className="mt-0.5 text-muted">{s.bio}</p> : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
