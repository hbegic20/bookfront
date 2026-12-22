import { randomBytes } from 'node:crypto';
import { createClient } from '@supabase/supabase-js';

const args = process.argv.slice(2);
const passwordFlag = args.indexOf('--password');
const givenPassword = passwordFlag === -1 ? null : args.splice(passwordFlag, 2)[1];
const [login, slug, role = 'owner'] = args;
if (!login || !slug || !['owner', 'staff'].includes(role) || (passwordFlag !== -1 && !givenPassword)) {
  console.error('Usage: npm run member:add -- <email|phone> <tenant-slug> [owner|staff] [--password <password>]');
  process.exit(1);
}
if (givenPassword && givenPassword.length < 8) {
  console.error('The password needs at least 8 characters.');
  process.exit(1);
}

function parseLogin(value) {
  const trimmed = value.trim();
  if (trimmed.includes('@')) return { email: trimmed.toLowerCase() };
  let digits = trimmed.replace(/[^\d+]/g, '');
  if (digits.startsWith('+')) digits = digits.slice(1);
  else if (digits.startsWith('00')) digits = digits.slice(2);
  else if (digits.startsWith('0')) digits = '387' + digits.slice(1);
  else return null;
  return /^\d{8,15}$/.test(digits) ? { phone: digits } : null;
}

const id = parseLogin(login);
if (!id) {
  console.error(`"${login}" is not an email or a phone number (start local numbers with 0, others with +).`);
  process.exit(1);
}

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

const { data: tenant, error: tenantError } = await db.from('tenants').select('id, slug').eq('slug', slug).maybeSingle();
if (tenantError || !tenant) {
  console.error(`Tenant "${slug}" not found.`);
  process.exit(1);
}

async function findUser() {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => (id.email ? u.email?.toLowerCase() === id.email : u.phone === id.phone));
    if (user || data.users.length < 200) return user ?? null;
  }
}

const password = givenPassword ?? randomBytes(9).toString('base64url');
const contact = id.email ? { email: id.email, email_confirm: true } : { phone: id.phone, phone_confirm: true };

let user = await findUser();
const created = !user;
if (created) {
  const { data, error } = await db.auth.admin.createUser({ ...contact, password });
  if (error) throw error;
  user = data.user;
} else if (givenPassword) {
  const { error } = await db.auth.admin.updateUserById(user.id, { password });
  if (error) throw error;
}

const { error } = await db.from('tenant_members').upsert({ tenant_id: tenant.id, user_id: user.id, role });
if (error) throw error;

const shown = id.email ?? `+${id.phone}`;
console.log(`${shown} is now ${role} of ${tenant.slug}. They sign in at /admin/${tenant.slug}/login with their email or phone and password.`);
if (created && !givenPassword) {
  console.log(`Password: ${password}`);
} else if (!givenPassword) {
  console.log('Existing account: password unchanged. Pass --password <password> to set a new one.');
}
