import 'server-only';
import { headers } from 'next/headers';
import { tenantBasePath } from './resolve';

const PLATFORM_HOSTS = (process.env.PLATFORM_HOSTS ?? '').split(',').filter(Boolean);

export async function getBasePath(slug: string): Promise<string> {
  return tenantBasePath((await headers()).get('host'), slug, PLATFORM_HOSTS);
}
