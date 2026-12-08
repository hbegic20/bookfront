const backClass =
  'inline-flex size-11 shrink-0 items-center justify-center rounded-brand border border-primary-fg/70 hover:bg-primary-fg/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-fg';

export function FlowHeader({
  tenantName,
  title,
  back,
  stepLabel,
  progress,
}: {
  tenantName: string;
  title: string;
  back: { href: string; label: string } | { onClick: () => void; label: string };
  stepLabel?: string;
  progress?: { total: number; done: number };
}) {
  return (
    <div className="bg-primary text-primary-fg">
      <div className="mx-auto max-w-xl px-4 pt-4 pb-5">
        <div className="flex items-center gap-3">
          {'href' in back ? (
            <a href={back.href} aria-label={back.label} className={backClass}>
              <BackIcon />
            </a>
          ) : (
            <button type="button" onClick={back.onClick} aria-label={back.label} className={backClass}>
              <BackIcon />
            </button>
          )}
          <p className="font-heading text-lg font-bold">{tenantName}</p>
        </div>
        {stepLabel ? <p className="mt-5 text-[13px]">{stepLabel}</p> : null}
        <h1 className={`text-[26px] leading-tight font-bold ${stepLabel ? 'mt-1' : 'mt-5'}`}>{title}</h1>
        {progress ? (
          <div className="mt-4 flex gap-1.5" aria-hidden="true">
            {Array.from({ length: progress.total }, (_, i) => (
              <span key={i} className={`h-1.5 flex-1 rounded-full ${i < progress.done ? 'bg-primary-fg' : 'bg-primary-fg/30'}`} />
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}

function BackIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M15 18l-6-6 6-6" />
    </svg>
  );
}
