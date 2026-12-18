import { z } from 'zod';
import { parseLoginId, type LoginId } from './login-id';

export const MEMBER_ROLES = ['owner', 'staff'] as const;
export type MemberRole = (typeof MEMBER_ROLES)[number];

export interface TeamMember {
  userId: string;
  login: string;
  role: MemberRole;
}

const newMember = z.object({ login: z.string().max(200), role: z.enum(MEMBER_ROLES) });

export function parseNewMember(input: unknown): { id: LoginId; role: MemberRole } | null {
  const parsed = newMember.safeParse(input);
  if (!parsed.success) return null;
  const id = parseLoginId(parsed.data.login);
  return id ? { id, role: parsed.data.role } : null;
}

export function loginLabel(user: { email?: string | null; phone?: string | null }): string {
  if (user.email) return user.email;
  return user.phone ? `+${user.phone.replace(/^\+/, '')}` : '';
}

export function matchesLogin(user: { email?: string | null; phone?: string | null }, id: LoginId): boolean {
  if ('email' in id) return user.email?.toLowerCase() === id.email;
  return !!user.phone && user.phone.replace(/^\+/, '') === id.phone.slice(1);
}

export type RemoveCheck = 'ok' | 'self' | 'lastOwner' | 'missing';

export function canRemove(members: TeamMember[], userId: string, selfId: string): RemoveCheck {
  const target = members.find((m) => m.userId === userId);
  if (!target) return 'missing';
  if (userId === selfId) return 'self';
  if (target.role === 'owner' && members.filter((m) => m.role === 'owner').length <= 1) return 'lastOwner';
  return 'ok';
}

export function sortMembers(members: TeamMember[]): TeamMember[] {
  return [...members].sort((a, b) => (a.role === b.role ? a.login.localeCompare(b.login) : a.role === 'owner' ? -1 : 1));
}
