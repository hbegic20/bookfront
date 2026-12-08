import { monogram } from '@/lib/pwa/manifest';
import type { TenantConfig } from '@/lib/tenant/schema';

export function brandingUrl(path: string): string {
  return `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/branding/${path}`;
}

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
    return <img src={brandingUrl(config.logo.path)} alt={config.logo.alt} height={size} className="w-auto" style={{ height: size }} />;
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
