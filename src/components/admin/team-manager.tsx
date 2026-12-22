'use client';

import { useId, useState, useTransition, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { addMember, removeMember } from '@/app/admin/[tenant]/(panel)/team/actions';
import { CopyButton } from '@/components/admin/copy-button';
import { DeleteButton, mediaCard } from '@/components/admin/media-controls';
import { Field, inputClass } from '@/components/booking/field';
import { Alert } from '@/components/ui/alert';
import { primaryButton, secondaryButton } from '@/components/ui/styles';
import { MEMBER_ROLES, type MemberRole, type TeamMember } from '@/lib/admin/team';

type Added = { login: string; password: string | null };
type AddError = 'invalid' | 'exists' | 'failed';
type RemoveError = 'self' | 'lastOwner' | 'failed';

export function TeamManager({ slug, members, selfId }: { slug: string; members: TeamMember[]; selfId: string }) {
  const t = useTranslations('admin.team');
  const router = useRouter();
  const loginId = useId();
  const roleId = useId();
  const listId = useId();
  const [login, setLogin] = useState('');
  const [role, setRole] = useState<MemberRole>('staff');
  const [added, setAdded] = useState<Added | null>(null);
  const [error, setError] = useState<AddError | null>(null);
  const [pending, start] = useTransition();

  function submit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setAdded(null);
    start(async () => {
      const result = await addMember(slug, { login, role });
      if (!result.ok) {
        setError(result.reason === 'forbidden' ? 'failed' : result.reason);
        return;
      }
      setAdded({ login: login.trim(), password: result.password });
      setLogin('');
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <section className={mediaCard} aria-labelledby={`${loginId}-title`}>
        <div>
          <h2 id={`${loginId}-title`} className="text-xl font-bold">
            {t('add.title')}
          </h2>
          <p className="mt-1 text-muted">{t('add.intro')}</p>
        </div>
        <form onSubmit={submit} className="flex flex-col gap-4">
          <Field label={t('add.login')} htmlFor={loginId} hint={t('add.loginHint')}>
            <input
              id={loginId}
              value={login}
              onChange={(e) => setLogin(e.target.value)}
              required
              maxLength={200}
              autoComplete="off"
              aria-describedby={`${loginId}-hint`}
              placeholder={t('add.loginPlaceholder')}
              className={inputClass}
            />
          </Field>
          <Field label={t('add.role')} htmlFor={roleId} hint={t(`roleHint.${role}`)}>
            <select
              id={roleId}
              value={role}
              onChange={(e) => setRole(e.target.value as MemberRole)}
              aria-describedby={`${roleId}-hint`}
              className={inputClass}
            >
              {MEMBER_ROLES.map((r) => (
                <option key={r} value={r}>
                  {t(`role.${r}`)}
                </option>
              ))}
            </select>
          </Field>
          <div>
            <button type="submit" disabled={pending} className={primaryButton}>
              {pending ? t('add.adding') : t('add.submit')}
            </button>
          </div>
          {error ? <Alert>{t(`add.error.${error}`)}</Alert> : null}
          {added ? (
            <div role="status" className="flex flex-col gap-3 rounded-brand border border-primary bg-primary-soft px-4 py-3">
              <p className="font-medium">{t('add.done', { login: added.login })}</p>
              {added.password ? (
                <>
                  <p>{t('add.password')}</p>
                  <p className="font-mono text-lg font-semibold break-all">{added.password}</p>
                  <p className="text-sm text-muted">{t('add.passwordHint')}</p>
                  <div>
                    <CopyButton
                      text={t('add.share', { login: added.login, password: added.password })}
                      label={t('add.copy')}
                      doneLabel={t('add.copied')}
                      className={secondaryButton}
                    />
                  </div>
                </>
              ) : (
                <p>{t('add.existing')}</p>
              )}
            </div>
          ) : null}
        </form>
      </section>

      <section aria-labelledby={listId} className="flex flex-col gap-3">
        <h2 id={listId} className="text-xl font-bold">
          {t('list.title', { count: members.length })}
        </h2>
        <ul className="flex flex-col gap-2">
          {members.map((member) => (
            <MemberRow key={member.userId} slug={slug} member={member} self={member.userId === selfId} />
          ))}
        </ul>
      </section>
    </div>
  );
}

function MemberRow({ slug, member, self }: { slug: string; member: TeamMember; self: boolean }) {
  const t = useTranslations('admin.team');
  const router = useRouter();
  const [pending, start] = useTransition();
  const [failed, setFailed] = useState<RemoveError | null>(null);
  const name = member.login || t('list.unknown');

  function remove() {
    setFailed(null);
    start(async () => {
      const result = await removeMember(slug, member.userId);
      if (!result.ok) {
        setFailed(result.reason === 'forbidden' ? 'failed' : result.reason);
        return;
      }
      router.refresh();
    });
  }

  return (
    <li className="rounded-brand border border-border px-4 py-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {name}
            {self ? <span className="ml-2 text-sm font-normal text-muted">{t('list.you')}</span> : null}
          </p>
          <p className="text-sm text-muted">{t(`role.${member.role}`)}</p>
        </div>
        {self ? null : (
          <DeleteButton
            label={t('list.remove', { login: name })}
            confirm={t('list.confirm')}
            cancel={t('list.cancel')}
            pending={pending}
            onDelete={remove}
          />
        )}
      </div>
      {failed ? (
        <p role="alert" className="mt-2 text-sm font-medium">
          {t(`list.error.${failed}`)}
        </p>
      ) : null}
    </li>
  );
}
