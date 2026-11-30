export const COOKIE_NAMES = {
  sessionGuard: 'medylan_sec_sid',
  consent: 'medylan_consent',
} as const;

export type CookieConsentChoice = 'all' | 'essential';

export interface SecureCookieOptions {
  domain?: string;
  expires?: Date;
  httpOnly?: boolean;
  maxAge?: number;
  path?: string;
  sameSite?: 'lax' | 'strict' | 'none' | boolean;
  secure?: boolean;
  partitioned?: boolean;
  priority?: 'low' | 'medium' | 'high';
}

export function isProductionEnv(): boolean {
  return (
    process.env.NODE_ENV === 'production' ||
    process.env.VERCEL_ENV === 'production'
  );
}

/**
 * Enforces baseline security attributes on server-issued cookies while preserving
 * explicit httpOnly/maxAge/expires configuration from callers like @supabase/ssr.
 */
export function hardenCookieOptions(
  options?: SecureCookieOptions,
): SecureCookieOptions {
  return {
    ...options,
    path: options?.path ?? '/',
    sameSite: options?.sameSite === 'strict' ? 'strict' : 'lax',
    secure: Boolean(options?.secure) || isProductionEnv(),
  };
}

/**
 * Returns strict HttpOnly server cookie attributes for session guard and consent cookies.
 */
export function getSecureServerCookieOptions(
  maxAgeSeconds = 60 * 60 * 24 * 30,
): {
  httpOnly: true;
  sameSite: 'lax';
  secure: boolean;
  path: '/';
  maxAge: number;
} {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProductionEnv(),
    path: '/',
    maxAge: maxAgeSeconds,
  };
}
