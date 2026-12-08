import { createClient } from '@supabase/supabase-js';

const [email, slug, role = 'owner'] = process.argv.slice(2);
if (!email || !slug || !['owner', 'staff'].includes(role)) {
  console.error('Usage: npm run member:add -- <email> <tenant-slug> [owner|staff]');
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

async function findUser(address) {
  for (let page = 1; ; page++) {
    const { data, error } = await db.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    const user = data.users.find((u) => u.email?.toLowerCase() === address.toLowerCase());
    if (user || data.users.length < 200) return user ?? null;
  }
}

let user = await findUser(email);
if (!user) {
  const { data, error } = await db.auth.admin.createUser({ email, email_confirm: true });
  if (error) throw error;
  user = data.user;
}

const { error } = await db.from('tenant_members').upsert({ tenant_id: tenant.id, user_id: user.id, role });
if (error) throw error;
console.log(`${email} is now ${role} of ${tenant.slug}. They sign in at /admin/login with an email code.`);
