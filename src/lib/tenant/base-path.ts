import 'server-only';
import { headers } from 'next/headers';
import { PLATFORM_HOSTS, tenantBasePath } from './resolve';

export async function getBasePath(slug: string): Promise<string> {
  return tenantBasePath((await headers()).get('host'), slug, PLATFORM_HOSTS);
}
