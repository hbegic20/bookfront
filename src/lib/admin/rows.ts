import type { ISODate } from '../booking/dates';
import { one, type Joined } from '../supabase/joined';
import type { BookingStatus } from './dashboard';

export function nameOf(relation: unknown): string {
  return one(relation as Joined<{ name: string }>)?.name ?? '';
}

export function customerOf(relation: unknown): { name: string; phone: string } {
  const c = one(relation as Joined<{ name: string; phone: string }>);
  return { name: c?.name ?? '', phone: c?.phone ?? '' };
}

export interface DayJob {
  id: string;
  startDate: ISODate;
  days: number;
  status: BookingStatus;
  service: string;
  customer: string;
  phone: string;
}

export function toDayJob(b: {
  id: string;
  start_date: string | null;
  days: number;
  status: string;
  services: unknown;
  customers: unknown;
}): DayJob {
  const c = customerOf(b.customers);
  return {
    id: b.id,
    startDate: b.start_date ?? '',
    days: b.days,
    status: b.status as BookingStatus,
    service: nameOf(b.services),
    customer: c.name,
    phone: c.phone,
  };
}

export interface QuoteRow {
  id: string;
  createdAt: string;
  vehicle: string;
  message: string;
  photos: number;
  customer: string;
  phone: string;
}

export function toQuoteRow(q: {
  id: string;
  created_at: string;
  vehicle: string;
  message: string;
  photo_paths: string[] | null;
  customers: unknown;
}): QuoteRow {
  const c = customerOf(q.customers);
  return {
    id: q.id,
    createdAt: q.created_at,
    vehicle: q.vehicle,
    message: q.message,
    photos: q.photo_paths?.length ?? 0,
    customer: c.name,
    phone: c.phone,
  };
}
