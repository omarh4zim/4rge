import { createServerClient } from '@supabase/ssr';
import type { Database } from './types';
import { NextResponse, type NextRequest } from 'next/server';
import { decideGate, needsProfile, type GateProfile } from '@/lib/auth/gates';

/**
 * Refreshes the Supabase session cookie and applies the doc 11 gates. This
 * is routing, not security: RLS and each route's own checks are the boundary.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient<Database>(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const path = request.nextUrl.pathname;
  let profile: GateProfile = null;
  if (user && needsProfile(path)) {
    const { data } = await supabase
      .from('profiles')
      .select('onboarded_at, account_type, is_admin')
      .eq('id', user.id)
      .maybeSingle();
    profile = data;
  }

  const target = decideGate(
    path,
    {
      signedIn: Boolean(user),
      emailConfirmed: Boolean(user?.email_confirmed_at),
      profile,
    },
    path + request.nextUrl.search
  );
  if (!target) return response;

  const redirect = NextResponse.redirect(new URL(target, request.url));
  // Keep any refreshed session cookies on the redirect.
  response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
