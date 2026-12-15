'use client';

import { useState, useTransition, type FormEvent } from 'react';
import { useTranslations } from 'next-intl';
import { signIn } from '@/app/admin/login/actions';
import { Field, inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { bigButton } from '@/components/ui/styles';

export function LoginForm({ next }: { next: string }) {
  const t = useTranslations('admin.login');
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const login = String(data.get('login') ?? '');
    const password = String(data.get('password') ?? '');
    startTransition(async () => {
      setError(null);
      const result = await signIn({ login, password, next });
      if (result && !result.ok) setError(t(result.error));
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-5">
      {error ? <Alert>{error}</Alert> : null}
      <p className="text-muted">{t('intro')}</p>
      <Field label={t('login')} htmlFor="login" hint={t('loginHint')}>
        <input
          id="login"
          name="login"
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          aria-describedby="login-hint"
          className={inputClass}
        />
      </Field>
      <Field label={t('password')} htmlFor="password">
        <input id="password" name="password" type="password" required autoComplete="current-password" className={inputClass} />
      </Field>
      <button type="submit" disabled={pending} className={`${bigButton} w-full`}>
        {pending ? t('signingIn') : t('signIn')}
      </button>
    </form>
  );
}
