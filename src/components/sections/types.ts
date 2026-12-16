import type { Tenant } from '@/lib/tenant/get-tenant';

export interface SectionProps {
  tenant: Tenant;
  basePath: string;
}

export const container = 'mx-auto w-full max-w-[1200px] px-6';
export const sectionY = 'py-14 md:py-20';
export const sectionTitle = 'text-[34px] leading-[1.05] font-bold tracking-tight text-balance md:text-[52px]';
