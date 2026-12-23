const block = 'rounded-brand bg-surface animate-pulse motion-reduce:animate-none';

export default function AdminLoading() {
  return (
    <div aria-hidden className="flex max-w-6xl flex-col gap-6 px-4 py-6 md:px-10 md:py-10">
      <div className="flex flex-col gap-3">
        <div className={`${block} h-9 w-56`} />
        <div className={`${block} h-5 w-full max-w-md`} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className={`${block} h-24`} />
        <div className={`${block} h-24`} />
        <div className={`${block} h-24`} />
        <div className={`${block} h-24`} />
      </div>
      <div className={`${block} h-72`} />
    </div>
  );
}
