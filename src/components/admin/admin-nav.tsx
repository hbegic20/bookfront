'use client';

import { CalendarDays, Clapperboard, ExternalLink, FileText, Images, Inbox, LayoutDashboard, MessageSquareQuote, Palette, Users } from 'lucide-react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';

const ICONS = {
  overview: LayoutDashboard,
  calendar: CalendarDays,
  requests: Inbox,
  quotes: MessageSquareQuote,
  content: FileText,
  gallery: Images,
  videos: Clapperboard,
  brand: Palette,
  team: Users,
};

export interface NavItem {
  href: string;
  label: string;
  icon: keyof typeof ICONS;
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
    <ul className="flex flex-col gap-1">
      {items.map((item) => {
        const active = isActive(item);
        const Icon = ICONS[item.icon];
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={active ? 'page' : undefined}
              className={`flex min-h-11 items-center gap-3 rounded-brand px-3 font-medium whitespace-nowrap ${
                active ? 'bg-primary text-primary-fg' : 'hover:bg-bg/10 hover:text-bg'
              }`}
            >
              <Icon aria-hidden="true" size={18} className="shrink-0" />
              <span className="flex-1">{item.label}</span>
              {item.badge ? (
                <span className="inline-flex min-w-6 items-center justify-center rounded-full bg-bg px-2 py-0.5 text-[13px] font-bold text-fg tabular-nums">
                  {item.badge}
                </span>
              ) : null}
            </Link>
          </li>
        );
      })}
      <li>
        <a
          href={publicHref}
          target="_blank"
          rel="noopener"
          className="flex min-h-11 items-center gap-3 rounded-brand px-3 font-medium whitespace-nowrap hover:bg-bg/10 hover:text-bg"
        >
          <ExternalLink aria-hidden="true" size={18} className="shrink-0" />
          {publicLabel}
        </a>
      </li>
    </ul>
  );
}
