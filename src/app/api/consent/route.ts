import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import {
  COOKIE_NAMES,
  getSecureServerCookieOptions,
  type CookieConsentChoice,
} from '@/lib/security/cookies';

const CONSENT_MAX_AGE_SECONDS = 60 * 60 * 24 * 180;

function parseConsentChoice(value: unknown): CookieConsentChoice | null {
  if (value === 'all' || value === 'essential') {
    return value;
  }
  return null;
}

export async function GET() {
  const cookieStore = await cookies();
  const rawChoice = cookieStore.get(COOKIE_NAMES.consent)?.value;
  const choice = parseConsentChoice(rawChoice);

  return NextResponse.json(
    { choice },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );
}

export async function POST(request: Request) {
  let body: { choice?: unknown } = {};
  try {
    body = (await request.json()) as { choice?: unknown };
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 });
  }

  const choice = parseConsentChoice(body.choice);
  if (!choice) {
    return NextResponse.json({ error: 'Invalid consent choice' }, { status: 400 });
  }

  const response = NextResponse.json(
    { ok: true, choice },
    {
      headers: {
        'Cache-Control': 'no-store',
      },
    },
  );

  response.cookies.set(
    COOKIE_NAMES.consent,
    choice,
    getSecureServerCookieOptions(CONSENT_MAX_AGE_SECONDS),
  );

  return response;
}
