// Server-only: the anonymous guest from before joining the line needed an account. Its random token lives in an
// HttpOnly cookie and the database only ever saw its SHA-256 hash. No token is issued any more: one left on a browser
// only lets that guest see and leave the place it took, until the day's rollover clears it.
import { cookies, headers } from 'next/headers';
import { GUEST_COOKIE, hashGuestToken, isGuestToken } from '@/lib/guest';

export async function legacyGuestKey(): Promise<string | null> {
  const token = (await cookies()).get(GUEST_COOKIE)?.value;
  return isGuestToken(token) ? hashGuestToken(token) : null;
}

// The client's address as the proxy reports it, used only to key rate limits. The proxy in front (Caddy)
// replaces any X-Forwarded-For the client sends, so its first entry is the real peer.
export async function clientAddress(): Promise<string> {
  const list = (await headers()).get('x-forwarded-for');
  return list?.split(',')[0]?.trim() || 'local';
}
