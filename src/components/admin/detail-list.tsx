import type { ReactNode } from 'react';

export function DetailList({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-brand bg-surface p-5">
      {rows.map(([k, v]) => (
        <div key={k} className="contents">
          <dt className="text-muted">{k}</dt>
          <dd className="font-medium break-words whitespace-pre-line">{v}</dd>
        </div>
      ))}
    </dl>
  );
}
