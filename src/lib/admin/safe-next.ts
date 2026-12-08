export function safeAdminPath(next: string | null | undefined): string {
  if (!next || !/^\/admin(\/[a-z0-9-]+)*\/?$/.test(next)) return '/admin';
  return next;
}
