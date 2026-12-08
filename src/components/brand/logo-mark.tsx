import Image from 'next/image';
import { monogram } from '@/lib/pwa/manifest';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import type { TenantConfig } from '@/lib/tenant/schema';

export function LogoMark({
  config,
  tone = 'default',
  size = 44,
}: {
  config: Pick<TenantConfig, 'name' | 'logo'>;
  tone?: 'default' | 'onInk';
  size?: number;
}) {
  if (config.logo) {
    return (
      <Image
        src={publicStorageUrl('branding', config.logo.path)}
        alt={config.logo.alt}
        width={size * 4}
        height={size}
        className="w-auto"
        style={{ height: size }}
      />
    );
  }

  const text = monogram(config.name);
  const filled = tone === 'default';
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size, fontSize: Math.round(size / Math.max(2.2, text.length * 0.9)) }}
      className={`relative inline-flex shrink-0 items-center justify-center rounded-brand font-heading font-bold tracking-tight ${
        filled ? 'bg-primary text-primary-fg' : 'border border-on-ink/40 text-bg'
      }`}
    >
      <span
        className={`absolute inset-[3px] rounded-[calc(var(--brand-radius)-3px)] border border-dashed ${
          filled ? 'border-primary-fg/70' : 'border-on-ink'
        }`}
      />
      {text}
    </span>
  );
}
