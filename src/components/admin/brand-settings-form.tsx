'use client';

import { useActionState, useId, useState, type CSSProperties, type ChangeEvent } from 'react';
import Image from 'next/image';
import { useTranslations } from 'next-intl';
import { saveBrand, type BrandSaveState } from '@/app/admin/[tenant]/brand/actions';
import { Field, inputClass } from '@/components/booking/field';
import { LogoMark } from '@/components/brand/logo-mark';
import { BRAND_FONTS, checkLogoFile, logoPath, type Brand } from '@/lib/admin/brand';
import { monogram } from '@/lib/pwa/manifest';
import { createSupabaseBrowserClient } from '@/lib/supabase/browser';
import { publicStorageUrl } from '@/lib/supabase/storage-url';
import type { Theme } from '@/lib/tenant/schema';
import { checkThemeContrast, googleFontsHref, themeToCssVars } from '@/lib/theme/theme';

type ColorKey = keyof Theme['colors'];
const COLOR_KEYS: ColorKey[] = ['bg', 'surface', 'text', 'muted', 'primary', 'primaryText', 'border', 'ink'];
const HEX = /^#[0-9a-fA-F]{6}$/;

export function BrandSettingsForm({
  slug,
  tenantId,
  name,
  headline,
  initial,
}: {
  slug: string;
  tenantId: string;
  name: string;
  headline: string;
  initial: Brand;
}) {
  const t = useTranslations('admin.brand');
  const [theme, setTheme] = useState<Theme>(initial.theme);
  const [logo, setLogo] = useState<Brand['logo']>(initial.logo);
  const [uploading, setUploading] = useState(false);
  const [logoError, setLogoError] = useState<'errorType' | 'errorSize' | 'errorUpload' | null>(null);
  const [state, action, pending] = useActionState<BrandSaveState, FormData>(saveBrand, { status: 'idle' });

  const issues = checkThemeContrast(theme);
  const dirty = JSON.stringify({ theme, logo }) !== JSON.stringify(initial);
  const fonts = [...new Set([...BRAND_FONTS, initial.theme.fontHeading, initial.theme.fontBody])].sort();
  const fileId = useId();

  const setColor = (key: ColorKey, value: string) => setTheme((th) => ({ ...th, colors: { ...th.colors, [key]: value } }));

  async function discardUpload(path: string | undefined) {
    if (path && path !== initial.logo?.path) await createSupabaseBrowserClient().storage.from('branding').remove([path]);
  }

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = checkLogoFile(file);
    if (check !== 'ok') {
      setLogoError(check === 'type' ? 'errorType' : 'errorSize');
      return;
    }
    setLogoError(null);
    setUploading(true);
    const path = logoPath(tenantId, file.type as Parameters<typeof logoPath>[1], Date.now());
    const { error } = await createSupabaseBrowserClient()
      .storage.from('branding')
      .upload(path, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
    setUploading(false);
    if (error) {
      setLogoError('errorUpload');
      return;
    }
    await discardUpload(logo?.path);
    setLogo({ path, alt: logo?.alt || name });
  }

  async function removeLogo() {
    await discardUpload(logo?.path);
    setLogo(null);
  }

  async function reset() {
    await discardUpload(logo?.path);
    setTheme(initial.theme);
    setLogo(initial.logo);
  }

  return (
    <form action={action} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,420px)]">
      <link rel="stylesheet" href={googleFontsHref(theme)} />
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="brand" value={JSON.stringify({ theme, logo })} />

      <div className="flex flex-col gap-8">
        <section className="flex flex-col gap-4 rounded-brand border border-border p-5" aria-labelledby="brand-logo">
          <h2 id="brand-logo" className="text-xl font-bold">
            {t('logo.title')}
          </h2>
          <div className="flex min-h-20 items-center rounded-brand bg-surface p-4">
            {logo ? (
              <LogoMark config={{ name, logo }} size={56} />
            ) : (
              <p className="text-muted">{t('logo.none')}</p>
            )}
          </div>
          <p id={`${fileId}-hint`} className="text-sm text-muted">
            {t('logo.hint')}
          </p>
          <div className="flex flex-wrap gap-3">
            <label
              htmlFor={fileId}
              className="inline-flex min-h-11 cursor-pointer items-center rounded-brand border border-primary px-4 font-semibold text-primary focus-within:outline-2 focus-within:outline-primary hover:bg-primary/10"
            >
              {uploading ? t('logo.uploading') : logo ? t('logo.replace') : t('logo.upload')}
              <input
                id={fileId}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                aria-describedby={`${fileId}-hint`}
                onChange={onFile}
                disabled={uploading}
                className="sr-only"
              />
            </label>
            {logo ? (
              <button type="button" onClick={removeLogo} className="min-h-11 rounded-brand px-4 font-semibold text-fg underline-offset-4 hover:underline">
                {t('logo.remove')}
              </button>
            ) : null}
          </div>
          {logoError ? (
            <p role="alert" className="font-medium text-fg">
              {t(`logo.${logoError}`)}
            </p>
          ) : null}
          {logo ? (
            <Field label={t('logo.alt')} htmlFor="logo-alt" hint={t('logo.altHint')}>
              <input
                id="logo-alt"
                value={logo.alt}
                maxLength={120}
                aria-describedby="logo-alt-hint"
                onChange={(e) => setLogo({ ...logo, alt: e.target.value })}
                className={inputClass}
              />
            </Field>
          ) : null}
        </section>

        <section className="flex flex-col gap-4 rounded-brand border border-border p-5" aria-labelledby="brand-colors">
          <h2 id="brand-colors" className="text-xl font-bold">
            {t('colors.title')}
          </h2>
          <Field label={t('colors.mode')} htmlFor="theme-mode">
            <select
              id="theme-mode"
              value={theme.mode}
              onChange={(e) => setTheme({ ...theme, mode: e.target.value as Theme['mode'] })}
              className={inputClass}
            >
              <option value="light">{t('colors.light')}</option>
              <option value="dark">{t('colors.dark')}</option>
            </select>
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {COLOR_KEYS.map((key) => (
              <ColorField
                key={key}
                id={`color-${key}`}
                label={t(`colors.${key}`)}
                hint={t('colors.hexHint')}
                value={theme.colors[key]}
                onChange={(v) => setColor(key, v)}
              />
            ))}
          </div>
        </section>

        <section className="flex flex-col gap-4 rounded-brand border border-border p-5" aria-labelledby="brand-type">
          <h2 id="brand-type" className="text-xl font-bold">
            {t('type.title')}
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t('type.fontHeading')} htmlFor="font-heading">
              <select
                id="font-heading"
                value={theme.fontHeading}
                onChange={(e) => setTheme({ ...theme, fontHeading: e.target.value })}
                className={inputClass}
              >
                {fonts.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('type.fontBody')} htmlFor="font-body">
              <select
                id="font-body"
                value={theme.fontBody}
                onChange={(e) => setTheme({ ...theme, fontBody: e.target.value })}
                className={inputClass}
              >
                {fonts.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </Field>
            <Field label={t('type.headingCase')} htmlFor="heading-case">
              <select
                id="heading-case"
                value={theme.headingCase}
                onChange={(e) => setTheme({ ...theme, headingCase: e.target.value as Theme['headingCase'] })}
                className={inputClass}
              >
                <option value="normal">{t('type.caseNormal')}</option>
                <option value="uppercase">{t('type.caseUpper')}</option>
              </select>
            </Field>
            <Field label={t('type.radius')} htmlFor="radius">
              <div className="flex min-h-11 items-center gap-3">
                <input
                  id="radius"
                  type="range"
                  min={0}
                  max={32}
                  value={theme.radius}
                  onChange={(e) => setTheme({ ...theme, radius: Number(e.target.value) })}
                  className="min-h-11 flex-1 accent-primary"
                />
                <output htmlFor="radius" className="w-14 text-right tabular-nums">
                  {t('type.radiusValue', { px: theme.radius })}
                </output>
              </div>
            </Field>
          </div>
        </section>
      </div>

      <div className="flex flex-col gap-6 lg:sticky lg:top-6 lg:self-start">
        <Preview theme={theme} logo={logo} name={name} headline={headline} />

        {issues.length > 0 ? (
          <div role="status" className="rounded-brand border-2 border-fg p-4">
            <p className="font-bold">{t('contrast.title')}</p>
            <p className="mt-1 text-sm">{t('contrast.intro')}</p>
            <ul className="mt-2 list-disc pl-5 text-sm">
              {issues.map((i) => (
                <li key={i.id}>
                  {t(`contrast.${i.id}`)} – {t('contrast.ratio', { ratio: i.ratio })}
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        <SaveMessage state={state} dirty={dirty} />

        <div className="flex flex-wrap gap-3">
          <button
            type="submit"
            disabled={pending || uploading || !dirty || issues.length > 0}
            className="min-h-12 flex-1 rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg hover:bg-primary/90 disabled:opacity-50"
          >
            {pending ? t('saving') : t('save')}
          </button>
          {dirty ? (
            <button type="button" onClick={reset} className="min-h-12 rounded-brand border border-border px-5 font-semibold hover:border-primary">
              {t('reset')}
            </button>
          ) : null}
        </div>
      </div>
    </form>
  );
}

function SaveMessage({ state, dirty }: { state: BrandSaveState; dirty: boolean }) {
  const t = useTranslations('admin.brand');
  if (state.status === 'saved' && !dirty) {
    return (
      <p role="status" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg">
        {t('saved')}
      </p>
    );
  }
  if (state.status === 'error' && state.reason !== 'contrast') {
    return (
      <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg">
        {t(`errors.${state.reason}`)}
      </p>
    );
  }
  return null;
}

function ColorField({
  id,
  label,
  hint,
  value,
  onChange,
}: {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    setShown(value);
    setDraft(value);
  }

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <div className="flex items-center gap-2">
        <input
          type="color"
          aria-label={label}
          value={value.toLowerCase()}
          onChange={(e) => onChange(e.target.value.toUpperCase())}
          className="h-11 w-14 shrink-0 cursor-pointer rounded-brand border border-border bg-bg p-1"
        />
        <input
          id={id}
          value={draft}
          maxLength={7}
          spellCheck={false}
          autoComplete="off"
          aria-describedby={`${id}-hint`}
          aria-invalid={!HEX.test(draft)}
          onChange={(e) => {
            const next = e.target.value.startsWith('#') ? e.target.value : `#${e.target.value}`;
            setDraft(next);
            if (HEX.test(next)) onChange(next.toUpperCase());
          }}
          onBlur={() => setDraft(value)}
          className={`${inputClass} font-mono uppercase`}
        />
      </div>
      <p id={`${id}-hint`} className="sr-only">
        {hint}
      </p>
    </div>
  );
}

function Preview({ theme, logo, name, headline }: { theme: Theme; logo: Brand['logo']; name: string; headline: string }) {
  const t = useTranslations('admin.brand.preview');
  const logoUrl = logo ? publicStorageUrl('branding', logo.path) : null;

  return (
    <section aria-labelledby="brand-preview" className="flex flex-col gap-4">
      <h2 id="brand-preview" className="text-xl font-bold">
        {t('title')}
      </h2>
      <div
        style={themeToCssVars(theme) as CSSProperties}
        className="overflow-hidden rounded-brand border border-border bg-bg font-body text-fg"
        aria-label={t('site')}
        role="img"
      >
        <div className="flex items-center gap-3 border-b border-border px-4 py-3">
          <LogoMark config={{ name, logo }} size={32} />
          {logo ? null : <span className="font-heading font-bold">{name}</span>}
        </div>
        <div className="flex flex-col gap-3 px-4 py-6">
          <p className="font-heading text-2xl leading-tight font-bold" style={{ textTransform: 'var(--brand-heading-case)' as CSSProperties['textTransform'] }}>
            {headline || name}
          </p>
          <span className="inline-flex min-h-11 w-fit items-center rounded-brand bg-primary px-5 font-semibold text-primary-fg">{t('book')}</span>
        </div>
        <div className="bg-surface px-4 py-4">
          <div className="rounded-brand border border-border bg-bg p-4">
            <p className="font-heading font-bold">{t('card')}</p>
            <p className="text-sm text-muted">{t('cardText')}</p>
          </div>
        </div>
        <div className="bg-ink px-4 py-4 text-bg">{t('band')}</div>
      </div>

      <h3 className="font-bold">{t('icons')}</h3>
      <div className="flex flex-wrap gap-6">
        <figure className="flex flex-col items-center gap-2">
          <AppIcon theme={theme} logoUrl={logoUrl} name={name} safe={0.78} className="rounded-[22%]" />
          <figcaption className="text-sm text-muted">{t('iconAny')}</figcaption>
        </figure>
        <figure className="flex flex-col items-center gap-2">
          <AppIcon theme={theme} logoUrl={logoUrl} name={name} safe={0.62} className="rounded-full" />
          <figcaption className="text-sm text-muted">{t('iconMaskable')}</figcaption>
        </figure>
      </div>
    </section>
  );
}

function AppIcon({
  theme,
  logoUrl,
  name,
  safe,
  className,
}: {
  theme: Theme;
  logoUrl: string | null;
  name: string;
  safe: number;
  className: string;
}) {
  const size = 88;
  const text = monogram(name);
  const inner = Math.round(size * safe);
  return (
    <div
      aria-hidden="true"
      className={`flex items-center justify-center overflow-hidden shadow-md ${className}`}
      style={{ width: size, height: size, background: theme.colors.primary, color: theme.colors.primaryText }}
    >
      {logoUrl ? (
        <Image src={logoUrl} alt="" width={inner} height={inner} style={{ objectFit: 'contain', width: inner, height: inner }} />
      ) : (
        <span style={{ fontSize: Math.round(inner / Math.max(1.6, text.length * 0.62)), fontWeight: 700, letterSpacing: '-0.03em' }}>{text}</span>
      )}
    </div>
  );
}
