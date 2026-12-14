'use client';

import { useTranslations } from 'next-intl';
import { Field, inputClass } from './field';

export function CustomerFields() {
  const t = useTranslations('booking');
  return (
    <>
      <Field label={t('name')} htmlFor="name">
        <input id="name" name="name" required minLength={2} maxLength={80} autoComplete="name" className={inputClass} />
      </Field>
      <Field label={t('phone')} htmlFor="phone" hint={t('phoneHint')}>
        <input
          id="phone"
          name="phone"
          type="tel"
          inputMode="tel"
          required
          minLength={6}
          maxLength={30}
          autoComplete="tel"
          aria-describedby="phone-hint"
          className={inputClass}
        />
      </Field>
      <Field label={t('email')} htmlFor="email">
        <input id="email" name="email" type="email" autoComplete="email" className={inputClass} />
      </Field>
    </>
  );
}
