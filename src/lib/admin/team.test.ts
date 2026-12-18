import { describe, expect, it } from 'vitest';
import { canRemove, loginLabel, matchesLogin, parseNewMember, sortMembers, type TeamMember } from './team';

const owner: TeamMember = { userId: 'a', login: 'owner@shop.ba', role: 'owner' };
const staff: TeamMember = { userId: 'b', login: '+38761111222', role: 'staff' };

describe('parseNewMember', () => {
  it('accepts an email or a phone with a role', () => {
    expect(parseNewMember({ login: ' Ana@Shop.ba ', role: 'staff' })).toEqual({ id: { email: 'ana@shop.ba' }, role: 'staff' });
    expect(parseNewMember({ login: '061 111 222', role: 'owner' })).toEqual({ id: { phone: '+38761111222' }, role: 'owner' });
  });

  it('rejects bad logins and unknown roles', () => {
    expect(parseNewMember({ login: 'ana', role: 'staff' })).toBeNull();
    expect(parseNewMember({ login: 'ana@shop.ba', role: 'admin' })).toBeNull();
    expect(parseNewMember(null)).toBeNull();
  });
});

describe('loginLabel', () => {
  it('prefers the email and shows phones with a plus', () => {
    expect(loginLabel({ email: 'ana@shop.ba', phone: '38761111222' })).toBe('ana@shop.ba');
    expect(loginLabel({ email: '', phone: '38761111222' })).toBe('+38761111222');
    expect(loginLabel({})).toBe('');
  });
});

describe('matchesLogin', () => {
  it('matches emails case-insensitively and phones with or without a plus', () => {
    expect(matchesLogin({ email: 'Ana@Shop.ba' }, { email: 'ana@shop.ba' })).toBe(true);
    expect(matchesLogin({ phone: '38761111222' }, { phone: '+38761111222' })).toBe(true);
    expect(matchesLogin({ phone: '+38761111222' }, { phone: '+38761111222' })).toBe(true);
    expect(matchesLogin({ email: 'x@shop.ba' }, { phone: '+38761111222' })).toBe(false);
  });
});

describe('canRemove', () => {
  it('lets an owner remove someone else', () => {
    expect(canRemove([owner, staff], 'b', 'a')).toBe('ok');
  });

  it('never removes yourself or the last owner', () => {
    expect(canRemove([owner, staff], 'a', 'a')).toBe('self');
    expect(canRemove([owner, staff], 'a', 'b')).toBe('lastOwner');
    expect(canRemove([owner, { ...staff, role: 'owner' }], 'a', 'b')).toBe('ok');
  });

  it('reports unknown members', () => {
    expect(canRemove([owner], 'z', 'a')).toBe('missing');
  });
});

describe('sortMembers', () => {
  it('lists owners first, then by login', () => {
    const other: TeamMember = { userId: 'c', login: 'zed@shop.ba', role: 'owner' };
    expect(sortMembers([staff, other, owner]).map((m) => m.userId)).toEqual(['a', 'c', 'b']);
  });
});
