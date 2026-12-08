import { NextResponse, type NextRequest } from 'next/server';
import { safeAdminPath } from '@/lib/admin/safe-next';
import { createSupabaseServerClient } from '@/lib/supabase/server';

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get('code');
  const next = safeAdminPath(request.nextUrl.searchParams.get('next'));
  if (code) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(new URL(next, request.url));
  }
  const login = new URL('/admin/login', request.url);
  login.searchParams.set('error', 'link');
  login.searchParams.set('next', next);
  return NextResponse.redirect(login);
}
