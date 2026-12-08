'use client';

import { usePathname } from 'next/navigation';

export interface NavItem {
  href: string;
  label: string;
  match: 'exact' | 'prefix';
  also?: string[];
  badge?: number;
}

export function AdminNav({ items, publicHref, publicLabel }: { items: NavItem[]; publicHref: string; publicLabel: string }) {
  const pathname = usePathname();
  const isActive = (item: NavItem) =>
    item.match === 'exact'
      ? pathname === item.href
      : [item.href, ...(item.also ?? [])].some((p) => pathname === p || pathname.startsWith(`${p}/`));

  return (
    <ul className="flex gap-1 overflow-x-auto md:flex-col">
      {items.map((item) => {
        const active = isActive(item);
        return (
          <li key={item.href}>
            <a
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-brand px-3 font-medium whitespace-nowrap ${
                active ? 'bg-primary text-primary-fg' : 'hover:bg-bg/10 hover:text-bg'
              }`}
            >
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-bg px-2 py-0.5 text-[13px] font-bold text-fg tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </a>
          </li>
        );
      })}
      <li>
        <a
          href={publicHref}
          target="_blank"
          rel="noopener"
          className="flex min-h-11 items-center rounded-brand px-3 font-medium whitespace-nowrap hover:bg-bg/10 hover:text-bg"
        >
          {publicLabel} ↗
        </a>
      </li>
    </ul>
  );
}
