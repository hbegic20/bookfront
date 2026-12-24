'use client';

import { useActionState, useState, type ReactNode } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { saveContent, type ContentSaveState } from '@/app/admin/[tenant]/(panel)/content/actions';
import { Field, inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { bigButton, quietLinkButton, secondaryButton } from '@/components/ui/styles';
import type { ContactPatch } from '@/lib/admin/content';
import type { PageContent } from '@/lib/tenant/schema';

const MAX_STATS = 4;
const MAX_REVIEWS = 6;
const WEB_URL = /^https?:\/\/\S+\.\S+/i;

type Stat = PageContent['stats'][number] & { id: string };
type Review = PageContent['reviews'][number] & { id: string };

const withIds = <T,>(rows: T[], prefix = 'saved') => rows.map((r, i) => ({ ...r, id: `${prefix}-${i}` }));

const addButton =
  'inline-flex min-h-11 items-center gap-2 self-start rounded-brand border border-primary px-4 font-semibold text-primary hover:bg-primary/10 disabled:opacity-50';
const removeButton =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-brand border border-border text-fg hover:border-primary hover:text-primary';

export function ContentForm({
  slug,
  publicHref,
  initial,
  initialContact,
}: {
  slug: string;
  publicHref: string;
  initial: PageContent;
  initialContact: ContactPatch;
}) {
  const t = useTranslations('admin.content');

  const [eyebrow, setEyebrow] = useState(initial.eyebrow);
  const [headline, setHeadline] = useState(initial.headline);
  const [subheadline, setSubheadline] = useState(initial.subheadline);
  const [stats, setStats] = useState<Stat[]>(() => withIds(initial.stats));
  const [reviews, setReviews] = useState<Review[]>(() => withIds(initial.reviews));
  const [reviewsUrl, setReviewsUrl] = useState(initial.reviewsUrl);
  const [contactDraft, setContactDraft] = useState(initialContact);
  const [state, action, pending] = useActionState<ContentSaveState, FormData>(saveContent, { status: 'idle' });

  const content: PageContent = {
    eyebrow: eyebrow.trim(),
    headline: headline.trim(),
    subheadline: subheadline.trim(),
    stats: stats.map(({ value, label }) => ({ value: value.trim(), label: label.trim() })),
    reviews: reviews.map(({ quote, author, detail }) => ({ quote: quote.trim(), author: author.trim(), detail: detail.trim() })),
    reviewsUrl: reviewsUrl.trim(),
  };
  const contact: ContactPatch = {
    ...contactDraft,
    phone: contactDraft.phone.trim(),
    address: contactDraft.address.trim(),
    city: contactDraft.city.trim(),
    mapUrl: contactDraft.mapUrl.trim(),
  };
  const dirty = JSON.stringify(content) !== JSON.stringify(initial) || JSON.stringify(contact) !== JSON.stringify(initialContact);
  const incomplete =
    content.stats.some((s) => !s.value || !s.label) || content.reviews.some((r) => !r.quote || !r.author);
  const badUrl = content.reviewsUrl !== '' && !WEB_URL.test(content.reviewsUrl);
  const badMapUrl = contact.mapUrl !== '' && !WEB_URL.test(contact.mapUrl);
  const setContact = (patch: Partial<ContactPatch>) => setContactDraft((c) => ({ ...c, ...patch }));

  function reset() {
    setEyebrow(initial.eyebrow);
    setHeadline(initial.headline);
    setSubheadline(initial.subheadline);
    const prefix = crypto.randomUUID();
    setStats(withIds(initial.stats, prefix));
    setReviews(withIds(initial.reviews, prefix));
    setReviewsUrl(initial.reviewsUrl);
    setContactDraft(initialContact);
  }

  const updateStat = (id: string, patch: Partial<Stat>) => setStats((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const updateReview = (id: string, patch: Partial<Review>) =>
    setReviews((rows) => rows.map((r) => (r.id === id ? { ...r, ...patch } : r)));

  return (
    <form action={action} className="flex flex-col gap-8">
      <input type="hidden" name="slug" value={slug} />
      <input type="hidden" name="content" value={JSON.stringify(content)} />
      <input type="hidden" name="contact" value={JSON.stringify(contact)} />

      <Card id="content-contact" title={t('contact.title')} intro={t('contact.intro')}>
        <Field label={t('contact.phone')} htmlFor="contact-phone" hint={t('contact.phoneHint')}>
          <input
            id="contact-phone"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            value={contactDraft.phone}
            maxLength={30}
            placeholder="+387 6x xxx xxx"
            aria-describedby="contact-phone-hint"
            onChange={(e) => setContact({ phone: e.target.value })}
            className={inputClass}
          />
        </Field>
        <div className="flex flex-wrap gap-x-6">
          {(['viber', 'whatsapp'] as const).map((app) => (
            <label key={app} className="inline-flex min-h-11 items-center gap-3 font-medium">
              <input
                type="checkbox"
                checked={contactDraft[app]}
                onChange={(e) => setContact({ [app]: e.target.checked })}
                className="size-5 accent-primary"
              />
              {t(`contact.${app}`)}
            </label>
          ))}
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('contact.address')} htmlFor="contact-address">
            <input
              id="contact-address"
              value={contactDraft.address}
              maxLength={120}
              onChange={(e) => setContact({ address: e.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label={t('contact.city')} htmlFor="contact-city">
            <input
              id="contact-city"
              value={contactDraft.city}
              maxLength={60}
              onChange={(e) => setContact({ city: e.target.value })}
              className={inputClass}
            />
          </Field>
        </div>
        <Field label={t('contact.mapUrl')} htmlFor="contact-map" hint={badMapUrl ? t('reviews.urlInvalid') : t('contact.mapUrlHint')}>
          <input
            id="contact-map"
            type="url"
            inputMode="url"
            value={contactDraft.mapUrl}
            maxLength={500}
            placeholder="https://maps.app.goo.gl/…"
            aria-describedby="contact-map-hint"
            aria-invalid={badMapUrl}
            onChange={(e) => setContact({ mapUrl: e.target.value })}
            className={inputClass}
          />
        </Field>
      </Card>

      <Card id="content-hero" title={t('hero.title')} intro={t('hero.intro')}>
        <Field label={t('hero.eyebrow')} htmlFor="eyebrow" hint={t('hero.eyebrowHint')}>
          <input
            id="eyebrow"
            value={eyebrow}
            maxLength={60}
            aria-describedby="eyebrow-hint"
            onChange={(e) => setEyebrow(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label={t('hero.headline')} htmlFor="headline" hint={t('hero.headlineHint')}>
          <input
            id="headline"
            value={headline}
            maxLength={120}
            aria-describedby="headline-hint"
            onChange={(e) => setHeadline(e.target.value)}
            className={inputClass}
          />
        </Field>
        <Field label={t('hero.subheadline')} htmlFor="subheadline">
          <textarea
            id="subheadline"
            value={subheadline}
            maxLength={240}
            rows={2}
            onChange={(e) => setSubheadline(e.target.value)}
            className={inputClass}
          />
        </Field>
      </Card>

      <Card id="content-stats" title={t('stats.title')} intro={t('stats.intro')}>
        {stats.length === 0 ? <p className="text-muted">{t('stats.empty')}</p> : null}
        <ol className="flex flex-col gap-4">
          {stats.map((s, i) => (
            <li key={s.id} className="grid items-end gap-3 sm:grid-cols-[140px_1fr_auto]">
              <Field label={t('stats.value', { n: i + 1 })} htmlFor={`stat-value-${s.id}`}>
                <input
                  id={`stat-value-${s.id}`}
                  value={s.value}
                  maxLength={12}
                  placeholder={t('stats.valuePlaceholder')}
                  onChange={(e) => updateStat(s.id, { value: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <Field label={t('stats.label', { n: i + 1 })} htmlFor={`stat-label-${s.id}`}>
                <input
                  id={`stat-label-${s.id}`}
                  value={s.label}
                  maxLength={48}
                  placeholder={t('stats.labelPlaceholder')}
                  onChange={(e) => updateStat(s.id, { label: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <button
                type="button"
                aria-label={t('stats.remove', { n: i + 1 })}
                onClick={() => setStats((rows) => rows.filter((r) => r.id !== s.id))}
                className={removeButton}
              >
                <Trash2 aria-hidden="true" size={18} />
              </button>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={stats.length >= MAX_STATS}
          onClick={() => setStats((rows) => [...rows, { id: crypto.randomUUID(), value: '', label: '' }])}
          className={addButton}
        >
          <Plus aria-hidden="true" size={18} />
          {stats.length >= MAX_STATS ? t('stats.max', { max: MAX_STATS }) : t('stats.add')}
        </button>
      </Card>

      <Card id="content-reviews" title={t('reviews.title')} intro={t('reviews.intro')}>
        {reviews.length === 0 ? <p className="text-muted">{t('reviews.empty')}</p> : null}
        <ol className="flex flex-col gap-5">
          {reviews.map((r, i) => (
            <li key={r.id} className="flex flex-col gap-3 rounded-brand bg-surface p-4">
              <div className="flex items-center justify-between gap-3">
                <p className="font-semibold">{t('reviews.item', { n: i + 1 })}</p>
                <button
                  type="button"
                  aria-label={t('reviews.remove', { n: i + 1 })}
                  onClick={() => setReviews((rows) => rows.filter((x) => x.id !== r.id))}
                  className={`${removeButton} bg-bg`}
                >
                  <Trash2 aria-hidden="true" size={18} />
                </button>
              </div>
              <Field label={t('reviews.quote')} htmlFor={`review-quote-${r.id}`}>
                <textarea
                  id={`review-quote-${r.id}`}
                  value={r.quote}
                  maxLength={400}
                  rows={3}
                  onChange={(e) => updateReview(r.id, { quote: e.target.value })}
                  className={inputClass}
                />
              </Field>
              <div className="grid gap-3 sm:grid-cols-2">
                <Field label={t('reviews.author')} htmlFor={`review-author-${r.id}`}>
                  <input
                    id={`review-author-${r.id}`}
                    value={r.author}
                    maxLength={60}
                    placeholder={t('reviews.authorPlaceholder')}
                    onChange={(e) => updateReview(r.id, { author: e.target.value })}
                    className={inputClass}
                  />
                </Field>
                <Field label={t('reviews.detail')} htmlFor={`review-detail-${r.id}`}>
                  <input
                    id={`review-detail-${r.id}`}
                    value={r.detail}
                    maxLength={60}
                    placeholder={t('reviews.detailPlaceholder')}
                    onChange={(e) => updateReview(r.id, { detail: e.target.value })}
                    className={inputClass}
                  />
                </Field>
              </div>
            </li>
          ))}
        </ol>
        <button
          type="button"
          disabled={reviews.length >= MAX_REVIEWS}
          onClick={() => setReviews((rows) => [...rows, { id: crypto.randomUUID(), quote: '', author: '', detail: '' }])}
          className={addButton}
        >
          <Plus aria-hidden="true" size={18} />
          {reviews.length >= MAX_REVIEWS ? t('reviews.max', { max: MAX_REVIEWS }) : t('reviews.add')}
        </button>
        <Field label={t('reviews.url')} htmlFor="reviews-url" hint={badUrl ? t('reviews.urlInvalid') : t('reviews.urlHint')}>
          <input
            id="reviews-url"
            type="url"
            inputMode="url"
            value={reviewsUrl}
            maxLength={500}
            placeholder="https://"
            aria-describedby="reviews-url-hint"
            aria-invalid={badUrl}
            onChange={(e) => setReviewsUrl(e.target.value)}
            className={inputClass}
          />
        </Field>
      </Card>

      <div className="flex flex-col gap-4">
        {incomplete ? <Alert role="status">{t('incomplete')}</Alert> : null}
        <SaveMessage state={state} dirty={dirty} />
        <div className="flex flex-wrap gap-3">
          <button type="submit" disabled={pending || !dirty || incomplete || badUrl || badMapUrl} className={`${bigButton} min-w-48`}>
            {pending ? t('saving') : t('save')}
          </button>
          {dirty ? (
            <button type="button" onClick={reset} className={`${secondaryButton} min-h-12`}>
              {t('reset')}
            </button>
          ) : null}
          <a href={publicHref} target="_blank" rel="noopener" className={`${quietLinkButton} min-h-12`}>
            {t('view')}
          </a>
        </div>
      </div>
    </form>
  );
}

function Card({ id, title, intro, children }: { id: string; title: string; intro: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4 rounded-brand border border-border p-5" aria-labelledby={id}>
      <div>
        <h2 id={id} className="text-xl font-bold">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted">{intro}</p>
      </div>
      {children}
    </section>
  );
}

function SaveMessage({ state, dirty }: { state: ContentSaveState; dirty: boolean }) {
  const t = useTranslations('admin.content');
  if (state.status === 'saved' && !dirty) return <Alert role="status">{t('saved')}</Alert>;
  if (state.status === 'error') return <Alert>{t(`errors.${state.reason}`)}</Alert>;
  return null;
}
