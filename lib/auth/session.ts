import crypto from 'crypto';
import type { NextResponse } from 'next/server';
import type { DbUser } from '@/lib/db/schema';

export const USER_SESSION_COOKIE = 'bhabhi_session';
export const ADMIN_SESSION_COOKIE = 'bhabhi_admin_session';

declare global {
  // eslint-disable-next-line no-var
  var __bhabhi_ephemeral_secret: string | undefined;
}

function getSigningSecret(): string {
  const configured =
    process.env.SESSION_SECRET?.trim() || process.env.ADMIN_PASSKEY?.trim();
  if (configured && configured.length >= 16) {
    return configured;
  }
  if (!globalThis.__bhabhi_ephemeral_secret) {
    globalThis.__bhabhi_ephemeral_secret = crypto.randomBytes(32).toString('hex');
  }
  return globalThis.__bhabhi_ephemeral_secret;
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
}

function base64UrlDecode(input: string): string {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const padLen = (4 - (normalized.length % 4)) % 4;
  return Buffer.from(normalized + '='.repeat(padLen), 'base64').toString('utf-8');
}

export interface SessionTokenPayload {
  sub: string;
  provider: string;
  role: 'user' | 'admin';
  iat: number;
  exp: number;
}

export function signSessionToken(
  sub: string,
  provider: string,
  role: 'user' | 'admin' = 'user',
  ttlSeconds = 60 * 60 * 24 * 14
): string {
  const now = Math.floor(Date.now() / 1000);
  const payload: SessionTokenPayload = {
    sub,
    provider,
    role,
    iat: now,
    exp: now + ttlSeconds,
  };
  const encodedPayload = base64UrlEncode(JSON.stringify(payload));
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(encodedPayload)
    .digest();
  return `${encodedPayload}.${base64UrlEncode(sig)}`;
}

export function verifySessionToken(token: string | null | undefined): SessionTokenPayload | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;

  const [encodedPayload, encodedSig] = parts;
  if (!encodedPayload || !encodedSig) return null;

  try {
    const expectedSig = base64UrlEncode(
      crypto.createHmac('sha256', getSigningSecret()).update(encodedPayload).digest()
    );
    const a = Buffer.from(encodedSig);
    const b = Buffer.from(expectedSig);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return null;
    }

    const parsed = JSON.parse(base64UrlDecode(encodedPayload)) as SessionTokenPayload;
    const now = Math.floor(Date.now() / 1000);
    if (!parsed.sub || !parsed.exp || parsed.exp < now) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function hashPasswordScrypt(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

export function verifyPasswordScrypt(password: string, storedHash: string | null | undefined): boolean {
  if (!storedHash || !password) return false;
  if (storedHash.startsWith('scrypt:')) {
    const parts = storedHash.split(':');
    if (parts.length !== 3) return false;
    const [, salt, hexHash] = parts;
    try {
      const derived = crypto.scryptSync(password, salt, 64);
      const storedBuf = Buffer.from(hexHash, 'hex');
      return derived.length === storedBuf.length && crypto.timingSafeEqual(derived, storedBuf);
    } catch {
      return false;
    }
  }
  return false;
}

export function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

export function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const pair of pairs) {
    const idx = pair.indexOf('=');
    if (idx === -1) continue;
    const key = pair.slice(0, idx).trim();
    if (key === name) {
      return decodeURIComponent(pair.slice(idx + 1).trim());
    }
  }
  return null;
}

export function extractTokenFromRequest(
  req: Request,
  cookieName: string
): string | null {
  const authHeader = req.headers.get('authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer) return bearer;
  }
  return parseCookieHeader(req.headers.get('cookie'), cookieName);
}

export function isHttpsRequest(req: Request): boolean {
  const proto = req.headers.get('x-forwarded-proto');
  if (proto) return proto.split(',')[0].trim() === 'https';
  return req.url.startsWith('https://');
}

export function attachSessionCookie(
  res: NextResponse,
  req: Request,
  cookieName: string,
  token: string,
  maxAgeSeconds = 60 * 60 * 24 * 14
) {
  const secure = isHttpsRequest(req);
  res.cookies.set(cookieName, token, {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
    maxAge: maxAgeSeconds,
  });
}

export function clearSessionCookie(res: NextResponse, req: Request, cookieName: string) {
  const secure = isHttpsRequest(req);
  res.cookies.set(cookieName, '', {
    httpOnly: true,
    secure,
    sameSite: secure ? 'none' : 'lax',
    path: '/',
    maxAge: 0,
  });
}

export interface SafeUserDto {
  id: string;
  email: string | null;
  phone: string | null;
  alias: string;
  avatarUrl: string;
  gender: 'male' | 'female';
  authProvider: 'guest' | 'google' | 'facebook' | 'phone' | 'email';
  gamesPlayed: number;
  gamesWon: number;
  bhabhiCount: number;
  guestGamesPlayed: number;
  hasPassword: boolean;
  isVerified: boolean;
}

export function sanitizeUser(u: DbUser): SafeUserDto {
  return {
    id: u.id,
    email: u.email,
    phone: u.phone,
    alias: u.alias,
    avatarUrl: u.avatarUrl,
    gender: (u.gender === 'female' ? 'female' : 'male'),
    authProvider: (u.authProvider as SafeUserDto['authProvider']) || 'guest',
    gamesPlayed: u.gamesPlayed || 0,
    gamesWon: u.gamesWon || 0,
    bhabhiCount: u.bhabhiCount || 0,
    guestGamesPlayed: u.guestGamesPlayed || 0,
    hasPassword: Boolean(u.passwordHash),
    isVerified: Boolean(u.isVerified),
  };
}
