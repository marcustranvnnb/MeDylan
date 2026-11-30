import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import {
  COOKIE_NAMES,
  getSecureServerCookieOptions,
  hardenCookieOptions,
} from '@/lib/security/cookies';

function attachSessionGuardCookie(
  request: NextRequest,
  response: NextResponse,
): NextResponse {
  if (!request.cookies.get(COOKIE_NAMES.sessionGuard)?.value) {
    response.cookies.set(
      COOKIE_NAMES.sessionGuard,
      crypto.randomUUID(),
      getSecureServerCookieOptions(60 * 60 * 24 * 30),
    );
  }
  return response;
}

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    return attachSessionGuardCookie(request, supabaseResponse);
  }

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => {
          request.cookies.set(name, value);
        });
        supabaseResponse = NextResponse.next({
          request,
        });
        cookiesToSet.forEach(({ name, value, options }) => {
          supabaseResponse.cookies.set(name, value, hardenCookieOptions(options));
        });
        if (headers) {
          Object.entries(headers).forEach(([headerKey, headerValue]) => {
            supabaseResponse.headers.set(headerKey, headerValue);
          });
        }
      },
    },
  });

  // Refresh session if expired; allow all guests and visitors through without redirect.
  try {
    await supabase.auth.getClaims();
  } catch {
    // Ignore transient auth refresh errors on public routes.
  }

  return attachSessionGuardCookie(request, supabaseResponse);
}
