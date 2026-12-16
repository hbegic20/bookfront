import Image from 'next/image';
import { getTranslations } from 'next-intl/server';
import { monogram } from '@/lib/pwa/manifest';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import { getStaff } from '@/lib/tenant/get-tenant';
import { SectionHeader } from './section-header';
import { SpotlightList } from './spotlight';
import { container, sectionY, type SectionProps } from './types';

export async function Team({ tenant }: SectionProps) {
  const [tSections, staff] = await Promise.all([
    getTranslations({ locale: tenant.config.defaultLocale, namespace: 'sections' }),
    getStaff(tenant.id),
  ]);
  if (staff.length === 0) return null;

  return (
    <section id="team" className={`${container} ${sectionY} scroll-mt-16`}>
      <SectionHeader title={tSections('team')} />
      {staff.some((s) => s.photo_path) ? (
        <ul className="mt-12 grid gap-5 [grid-template-columns:repeat(auto-fill,minmax(240px,1fr))]">
          {staff.map((s) => (
            <li key={s.id} className="reveal group relative aspect-[4/5] overflow-hidden rounded-brand bg-ink">
              {s.photo_path ? (
                <Image
                  src={publicStorageUrl('gallery', s.photo_path)}
                  alt={s.name}
                  fill
                  sizes="(min-width: 768px) 300px, 100vw"
                  className="object-cover transition duration-700 motion-safe:group-hover:scale-105"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="absolute inset-0 flex items-center justify-center bg-gradient-to-br from-primary to-ink font-heading text-6xl font-bold text-primary-fg"
                >
                  {monogram(s.name)}
                </span>
              )}
              <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink via-ink/20 via-45% to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-5 text-bg">
                <h3 className="text-[22px] leading-snug font-semibold">{s.name}</h3>
                {s.bio ? (
                  <p className="mt-1 text-on-ink transition duration-300 [@media(hover:hover)]:translate-y-2 [@media(hover:hover)]:opacity-0 group-hover:translate-y-0 group-hover:opacity-100">
                    {s.bio}
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <SpotlightList className="mt-12 grid gap-5 [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))]">
          {staff.map((s) => (
            <li
              key={s.id}
              className="reveal spotlight group relative flex flex-col items-start overflow-hidden rounded-brand border border-border bg-bg p-7 transition duration-300 hover:border-primary/40 hover:shadow-xl motion-safe:hover:-translate-y-1"
            >
              <span
                aria-hidden="true"
                className="relative flex size-20 items-center justify-center rounded-full bg-gradient-to-br from-primary to-ink font-heading text-2xl font-bold text-primary-fg shadow-lg ring-4 ring-primary/15 transition duration-500 group-hover:ring-primary/30 motion-safe:group-hover:scale-105"
              >
                {monogram(s.name)}
              </span>
              <h3 className="relative mt-6 text-[22px] leading-snug font-semibold">{s.name}</h3>
              {s.bio ? <p className="relative mt-1 text-muted">{s.bio}</p> : null}
            </li>
          ))}
        </SpotlightList>
      )}
    </section>
  );
}
