'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { sendLoginCode, verifyLoginCode } from '@/app/admin/login/actions';
import { Field, inputClass } from '@/components/booking/field';

const primaryButton =
  'min-h-12 w-full rounded-brand bg-primary px-5 text-lg font-semibold text-primary-fg hover:bg-primary/90 disabled:opacity-70';
const textButton = 'min-h-11 font-semibold text-primary underline-offset-4 hover:underline disabled:opacity-70';

export function LoginForm({ next, linkFailed }: { next: string; linkFailed: boolean }) {
  const t = useTranslations('admin.login');
  const [pending, startTransition] = useTransition();
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(linkFailed ? t('linkFailed') : null);

  function send(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    startTransition(async () => {
      setError(null);
      const result = await sendLoginCode({ email, next });
      if (!result.ok) return setError(t(result.error));
      setSent(true);
    });
  }

  function verify(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code') ?? '');
    startTransition(async () => {
      setError(null);
      const result = await verifyLoginCode({ email, code, next });
      if (result && !result.ok) setError(t(result.error));
    });
  }

  return (
    <div className="flex flex-col gap-5">
      {error ? (
        <p role="alert" className="rounded-brand border border-primary bg-primary-soft px-4 py-3 font-medium text-fg">
          {error}
        </p>
      ) : null}

      {!sent ? (
        <form key="email" onSubmit={send} className="flex flex-col gap-5">
          <p className="text-muted">{t('intro')}</p>
          <Field label={t('email')} htmlFor="email">
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={inputClass}
            />
          </Field>
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? t('sending') : t('sendCode')}
          </button>
        </form>
      ) : (
        <form key="code" onSubmit={verify} className="flex flex-col gap-5">
          <p role="status">{t('codeSent', { email })}</p>
          <Field label={t('code')} htmlFor="code" hint={t('codeHint')}>
            <input
              id="code"
              name="code"
              required
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="\d{6}"
              maxLength={6}
              aria-describedby="code-hint"
              className={`${inputClass} text-center text-2xl tracking-[0.4em] tabular-nums`}
            />
          </Field>
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? t('verifying') : t('verify')}
          </button>
          <div className="flex flex-wrap justify-between gap-3">
            <button type="button" onClick={() => send()} disabled={pending} className={textButton}>
              {t('resend')}
            </button>
            <button
              type="button"
              onClick={() => {
                setSent(false);
                setError(null);
              }}
              disabled={pending}
              className={textButton}
            >
              {t('changeEmail')}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
