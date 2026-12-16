'use client';

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Pencil, Trash2 } from 'lucide-react';
import { inputClass } from '@/components/booking/field';

export const mediaCard = 'flex flex-col gap-4 rounded-brand border border-border p-5';
export const mediaIconButton =
  'inline-flex size-11 items-center justify-center rounded-brand border border-border text-fg hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-border disabled:hover:text-fg';

type Result = { ok: boolean };

export function VisibilitySwitch({
  id,
  title,
  status,
  visible,
  onToggle,
}: {
  id: string;
  title: string;
  status: string;
  visible: boolean;
  onToggle: (visible: boolean) => Promise<Result>;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();

  return (
    <section className={`${mediaCard} sm:flex-row sm:items-center sm:justify-between`} aria-labelledby={id}>
      <div>
        <h2 id={id} className="text-xl font-bold">
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted">{status}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={visible}
        aria-labelledby={id}
        disabled={pending}
        onClick={() =>
          start(async () => {
            await onToggle(!visible);
            router.refresh();
          })
        }
        className={`relative inline-flex h-8 w-14 shrink-0 items-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary disabled:opacity-60 ${
          visible ? 'border-primary bg-primary' : 'border-border bg-surface'
        }`}
      >
        <span
          aria-hidden="true"
          className={`inline-block size-6 rounded-full bg-bg shadow transition-transform ${visible ? 'translate-x-6' : 'translate-x-0.5'}`}
        />
      </button>
    </section>
  );
}

export interface CaptionLabels {
  caption: string;
  add: string;
  edit: string;
  save: string;
  cancel: string;
  failed: string;
}

export function CaptionEditor({
  id,
  caption,
  maxLength,
  labels,
  onSave,
}: {
  id: string;
  caption: string;
  maxLength: number;
  labels: CaptionLabels;
  onSave: (caption: string) => Promise<Result>;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(caption);
  const [failed, setFailed] = useState(false);

  function cancel() {
    setDraft(caption);
    setEditing(false);
  }

  function save() {
    start(async () => {
      const result = await onSave(draft);
      setFailed(!result.ok);
      if (!result.ok) return;
      setEditing(false);
      router.refresh();
    });
  }

  if (!editing) {
    return (
      <button
        type="button"
        onClick={() => setEditing(true)}
        aria-label={labels.edit}
        className="flex min-h-11 w-full items-center justify-between gap-2 text-left hover:text-primary"
      >
        <span className={caption ? 'font-medium' : 'text-sm text-muted'}>{caption || labels.add}</span>
        <Pencil aria-hidden="true" size={16} className="shrink-0" />
      </button>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {labels.caption}
      </label>
      <input
        id={id}
        value={draft}
        maxLength={maxLength}
        autoFocus
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') save();
          if (e.key === 'Escape') cancel();
        }}
        className={inputClass}
      />
      <span className="flex gap-1">
        <button
          type="button"
          onClick={save}
          disabled={pending}
          className="min-h-11 rounded-brand bg-primary px-3 text-sm font-semibold text-primary-fg hover:bg-primary/90"
        >
          {labels.save}
        </button>
        <button type="button" onClick={cancel} className="min-h-11 px-2 text-sm font-semibold text-fg hover:underline">
          {labels.cancel}
        </button>
      </span>
      {failed ? (
        <p role="alert" className="text-sm font-medium">
          {labels.failed}
        </p>
      ) : null}
    </div>
  );
}

export function DeleteButton({
  label,
  confirm,
  cancel,
  pending,
  onDelete,
}: {
  label: string;
  confirm: string;
  cancel: string;
  pending: boolean;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);

  if (!confirming) {
    return (
      <button type="button" onClick={() => setConfirming(true)} aria-label={label} className={mediaIconButton}>
        <Trash2 aria-hidden="true" size={18} />
      </button>
    );
  }

  return (
    <span className="flex gap-1">
      <button
        type="button"
        onClick={onDelete}
        disabled={pending}
        className="min-h-11 rounded-brand bg-fg px-3 text-sm font-semibold text-bg hover:bg-fg/90"
      >
        {confirm}
      </button>
      <button type="button" onClick={() => setConfirming(false)} className="min-h-11 px-2 text-sm font-semibold text-fg hover:underline">
        {cancel}
      </button>
    </span>
  );
}
