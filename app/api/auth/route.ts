import { NextResponse } from 'next/server';
import { db, ensureTablesExist } from '@/lib/db';
import { users, type DbUser } from '@/lib/db/schema';
import { eq, or } from 'drizzle-orm';
import crypto from 'crypto';
import firebaseConfig from '@/firebase-applet-config.json';
import {
  USER_SESSION_COOKIE,
  attachSessionCookie,
  clearSessionCookie,
  extractTokenFromRequest,
  hashPasswordScrypt,
  sanitizeUser,
  signSessionToken,
  timingSafeStringEqual,
  verifyPasswordScrypt,
  verifySessionToken,
} from '@/lib/auth/session';
import { activeRooms } from '@/lib/game/room-manager';

export const dynamic = 'force-dynamic';

interface OtpChallenge {
  codeHash: string;
  expiresAt: number;
  attempts: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __bhabhi_users: Map<string, DbUser> | undefined;
  // eslint-disable-next-line no-var
  var __bhabhi_otp_challenges: Map<string, OtpChallenge> | undefined;
  // eslint-disable-next-line no-var
  var __bhabhi_recorded_rounds: Set<string> | undefined;
}

const inMemoryUsers: Map<string, DbUser> =
  globalThis.__bhabhi_users || (globalThis.__bhabhi_users = new Map());
const otpChallenges: Map<string, OtpChallenge> =
  globalThis.__bhabhi_otp_challenges || (globalThis.__bhabhi_otp_challenges = new Map());
const recordedRounds: Set<string> =
  globalThis.__bhabhi_recorded_rounds || (globalThis.__bhabhi_recorded_rounds = new Set());

function normalizePhone(raw: string): string {
  return raw.replace(/[^0-9+]/g, '').trim();
}

function hashOtp(phone: string, code: string): string {
  return crypto.createHash('sha256').update(`${phone}:${code}`).digest('hex');
}

async function findUserById(userId: string): Promise<DbUser | null> {
  if (db) {
    try {
      const [found] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
      if (found) {
        inMemoryUsers.set(found.id, found);
        return found;
      }
    } catch (err) {
      console.warn('DB select user warning:', err);
    }
  }
  return inMemoryUsers.get(userId) || null;
}

async function findUserByIdentifier(identifier: string): Promise<DbUser | null> {
  const clean = identifier.trim();
  const lower = clean.toLowerCase();
  if (db) {
    try {
      const [found] = await db
        .select()
        .from(users)
        .where(
          or(
            eq(users.email, lower),
            eq(users.phone, clean),
            eq(users.alias, clean),
            eq(users.id, clean)
          )
        )
        .limit(1);
      if (found) {
        inMemoryUsers.set(found.id, found);
        return found;
      }
    } catch (err) {
      console.warn('DB identifier lookup warning:', err);
    }
  }

  for (const u of inMemoryUsers.values()) {
    if (
      u.id === clean ||
      (u.email && u.email.toLowerCase() === lower) ||
      (u.phone && u.phone === clean) ||
      u.alias.toLowerCase() === lower
    ) {
      return u;
    }
  }
  return null;
}

async function upsertUser(user: DbUser): Promise<DbUser> {
  inMemoryUsers.set(user.id, user);
  if (db) {
    try {
      const [saved] = await db
        .insert(users)
        .values(user)
        .onConflictDoUpdate({
          target: users.id,
          set: {
            email: user.email,
            phone: user.phone,
            alias: user.alias,
            avatarUrl: user.avatarUrl,
            gender: user.gender,
            authProvider: user.authProvider,
            passwordHash: user.passwordHash,
            gamesPlayed: user.gamesPlayed,
            gamesWon: user.gamesWon,
            bhabhiCount: user.bhabhiCount,
            guestGamesPlayed: user.guestGamesPlayed,
            isVerified: user.isVerified,
            updatedAt: new Date(),
          },
        })
        .returning();
      if (saved) {
        inMemoryUsers.set(saved.id, saved);
        return saved;
      }
    } catch (err) {
      console.warn('DB upsert user warning:', err);
    }
  }
  return user;
}

async function verifyFirebaseIdToken(idToken: string): Promise<{
  uid: string;
  email: string;
  name?: string;
  picture?: string;
  emailVerified: boolean;
} | null> {
  if (!idToken || !firebaseConfig?.apiKey) return null;
  try {
    const res = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(
        firebaseConfig.apiKey
      )}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const account = data?.users?.[0];
    if (!account || !account.localId || !account.email) return null;
    return {
      uid: String(account.localId),
      email: String(account.email).toLowerCase(),
      name: account.displayName ? String(account.displayName) : undefined,
      picture: account.photoUrl ? String(account.photoUrl) : undefined,
      emailVerified: Boolean(account.emailVerified),
    };
  } catch (err) {
    console.warn('Firebase token verification error:', err);
    return null;
  }
}

function getAuthenticatedSession(req: Request) {
  const token = extractTokenFromRequest(req, USER_SESSION_COOKIE);
  const payload = verifySessionToken(token);
  if (!payload || payload.role !== 'user') return null;
  return payload;
}

export async function GET(req: Request) {
  try {
    await ensureTablesExist();
    const session = getAuthenticatedSession(req);
    if (!session) {
      return NextResponse.json({ success: true, authenticated: false, user: null });
    }

    const found = await findUserById(session.sub);
    if (!found) {
      return NextResponse.json({ success: true, authenticated: false, user: null });
    }

    return NextResponse.json({
      success: true,
      authenticated: true,
      user: sanitizeUser(found),
    });
  } catch (err: any) {
    console.error('Auth GET error:', err);
    return NextResponse.json({ success: false, authenticated: false, user: null }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    await ensureTablesExist();
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    // 0. LOGOUT
    if (action === 'LOGOUT') {
      const res = NextResponse.json({ success: true, message: 'Signed out cleanly' });
      clearSessionCookie(res, req, USER_SESSION_COOKIE);
      return res;
    }

    // 1. GUEST LOGIN (Restores existing guest session if valid token exists, or creates a fresh guest)
    if (action === 'GUEST_LOGIN') {
      const existingSession = getAuthenticatedSession(req);
      if (existingSession && existingSession.provider === 'guest') {
        const existingGuest = await findUserById(existingSession.sub);
        if (existingGuest) {
          const token = signSessionToken(existingGuest.id, 'guest', 'user');
          const res = NextResponse.json({
            success: true,
            user: sanitizeUser(existingGuest),
            sessionToken: token,
          });
          attachSessionCookie(res, req, USER_SESSION_COOKIE, token);
          return res;
        }
      }

      const guestNum = crypto.randomInt(100000, 999999);
      const alias =
        typeof body.alias === 'string' && body.alias.trim().length >= 2
          ? body.alias.trim().slice(0, 25)
          : `Guest-${guestNum}`;
      const gender = body.gender === 'female' ? 'female' : 'male';
      const avatarIdx = crypto.randomInt(1, 9);
      const avatarUrl =
        typeof body.avatarUrl === 'string' && body.avatarUrl.startsWith('/avatars/')
          ? body.avatarUrl
          : `/avatars/${gender}_${gender === 'male' ? 'm' : 'f'}${avatarIdx}.jpg`;
      const id = `guest_${crypto.randomBytes(6).toString('hex')}`;

      const guestUser: DbUser = {
        id,
        email: null,
        phone: null,
        alias,
        avatarUrl,
        gender,
        authProvider: 'guest',
        passwordHash: null,
        gamesPlayed: 0,
        gamesWon: 0,
        bhabhiCount: 0,
        guestGamesPlayed: 0,
        isVerified: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const saved = await upsertUser(guestUser);
      const token = signSessionToken(saved.id, 'guest', 'user');
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(saved),
        sessionToken: token,
      });
      attachSessionCookie(res, req, USER_SESSION_COOKIE, token);
      return res;
    }

    // 2. GOOGLE SIGN-IN (Requires real verified Firebase ID token)
    if (action === 'GOOGLE_SIGN_IN') {
      const idToken = typeof body.idToken === 'string' ? body.idToken.trim() : '';
      if (!idToken) {
        return NextResponse.json(
          { success: false, error: 'Verified Google sign-in token is required.' },
          { status: 401 }
        );
      }

      const verified = await verifyFirebaseIdToken(idToken);
      if (!verified || !verified.email) {
        return NextResponse.json(
          { success: false, error: 'Google token verification failed. Please sign in again.' },
          { status: 401 }
        );
      }

      const email = verified.email;
      const existingByEmail = await findUserByIdentifier(email);
      const id = existingByEmail?.id || `google_${verified.uid}`;
      const alias =
        existingByEmail?.alias ||
        verified.name ||
        email.split('@')[0];
      const gender = existingByEmail?.gender || (body.gender === 'female' ? 'female' : 'male');
      const avatarUrl =
        existingByEmail?.avatarUrl ||
        verified.picture ||
        (typeof body.avatarUrl === 'string' ? body.avatarUrl : '/avatars/male_m1.jpg');

      const nextUser: DbUser = {
        id,
        email,
        phone: existingByEmail?.phone || null,
        alias,
        avatarUrl,
        gender,
        authProvider: 'google',
        passwordHash: existingByEmail?.passwordHash || null,
        gamesPlayed: existingByEmail?.gamesPlayed || 0,
        gamesWon: existingByEmail?.gamesWon || 0,
        bhabhiCount: existingByEmail?.bhabhiCount || 0,
        guestGamesPlayed: 0,
        isVerified: true,
        createdAt: existingByEmail?.createdAt || new Date(),
        updatedAt: new Date(),
      };

      const saved = await upsertUser(nextUser);
      const token = signSessionToken(saved.id, 'google', 'user');
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(saved),
        sessionToken: token,
      });
      attachSessionCookie(res, req, USER_SESSION_COOKIE, token);
      return res;
    }

    // 3. EMAIL + PASSWORD SIGNUP
    if (action === 'EMAIL_SIGNUP') {
      const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
      const password = typeof body.password === 'string' ? body.password : '';
      const alias =
        typeof body.alias === 'string' && body.alias.trim().length >= 2
          ? body.alias.trim().slice(0, 25)
          : email.split('@')[0];
      const gender = body.gender === 'female' ? 'female' : 'male';
      const avatarUrl =
        typeof body.avatarUrl === 'string' && body.avatarUrl.startsWith('/avatars/')
          ? body.avatarUrl
          : `/avatars/${gender}_${gender === 'male' ? 'm' : 'f'}1.jpg`;

      if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        return NextResponse.json({ success: false, error: 'Please enter a valid email address.' }, { status: 400 });
      }
      if (password.length < 8) {
        return NextResponse.json({ success: false, error: 'Password must be at least 8 characters.' }, { status: 400 });
      }

      const existing = await findUserByIdentifier(email);
      if (existing) {
        return NextResponse.json(
          { success: false, error: 'An account with this email already exists. Please sign in.' },
          { status: 409 }
        );
      }

      const newUser: DbUser = {
        id: `email_${crypto.randomBytes(6).toString('hex')}`,
        email,
        phone: null,
        alias,
        avatarUrl,
        gender,
        authProvider: 'email',
        passwordHash: hashPasswordScrypt(password),
        gamesPlayed: 0,
        gamesWon: 0,
        bhabhiCount: 0,
        guestGamesPlayed: 0,
        isVerified: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const saved = await upsertUser(newUser);
      const token = signSessionToken(saved.id, 'email', 'user');
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(saved),
        sessionToken: token,
      });
      attachSessionCookie(res, req, USER_SESSION_COOKIE, token);
      return res;
    }

    // 4. PASSWORD SIGN-IN (Email / Phone / Alias + Password)
    if (action === 'PASSWORD_LOGIN') {
      const identifier = typeof body.identifier === 'string' ? body.identifier.trim() : '';
      const password = typeof body.password === 'string' ? body.password : '';

      if (!identifier || !password) {
        return NextResponse.json({ success: false, error: 'Email/phone and password are required.' }, { status: 400 });
      }

      const found = await findUserByIdentifier(identifier);
      if (!found || !verifyPasswordScrypt(password, found.passwordHash)) {
        return NextResponse.json({ success: false, error: 'Invalid credentials.' }, { status: 401 });
      }

      const token = signSessionToken(found.id, found.authProvider, 'user');
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(found),
        sessionToken: token,
      });
      attachSessionCookie(res, req, USER_SESSION_COOKIE, token);
      return res;
    }

    // 5. PHONE SEND OTP (Cryptographically random 6-digit OTP with 5-minute TTL)
    if (action === 'PHONE_SEND_OTP') {
      const phone = normalizePhone(typeof body.phone === 'string' ? body.phone : '');
      const digitCount = phone.replace(/\D/g, '').length;
      if (digitCount < 8 || digitCount > 15) {
        return NextResponse.json({ success: false, error: 'Please enter a valid phone number (8–15 digits).' }, { status: 400 });
      }

      const otp = String(crypto.randomInt(100000, 999999));
      otpChallenges.set(phone, {
        codeHash: hashOtp(phone, otp),
        expiresAt: Date.now() + 5 * 60 * 1000,
        attempts: 0,
      });

      const hasSmsGateway = Boolean(process.env.TWILIO_ACCOUNT_SID);
      return NextResponse.json({
        success: true,
        previewMode: !hasSmsGateway,
        previewCode: !hasSmsGateway ? otp : undefined,
        expiresInSeconds: 300,
        message: hasSmsGateway
          ? `Verification code sent to ${phone}`
          : `Preview mode: verification code generated for ${phone}`,
      });
    }

    // 6. PHONE VERIFY OTP (Strict 6-digit match + max 5 attempts + expiry)
    if (action === 'PHONE_VERIFY_OTP') {
      const phone = normalizePhone(typeof body.phone === 'string' ? body.phone : '');
      const code = typeof body.code === 'string' ? body.code.trim() : '';

      if (!phone || !/^\d{6}$/.test(code)) {
        return NextResponse.json({ success: false, error: 'Please enter the 6-digit verification code.' }, { status: 400 });
      }

      const challenge = otpChallenges.get(phone);
      if (!challenge || challenge.expiresAt < Date.now()) {
        otpChallenges.delete(phone);
        return NextResponse.json({ success: false, error: 'Verification code expired or not requested.' }, { status: 400 });
      }

      challenge.attempts += 1;
      if (challenge.attempts > 5) {
        otpChallenges.delete(phone);
        return NextResponse.json({ success: false, error: 'Too many invalid attempts. Request a new code.' }, { status: 429 });
      }

      const expectedHash = hashOtp(phone, code);
      if (!timingSafeStringEqual(challenge.codeHash, expectedHash)) {
        return NextResponse.json({ success: false, error: 'Incorrect verification code.' }, { status: 401 });
      }

      otpChallenges.delete(phone);

      const existing = await findUserByIdentifier(phone);
      const id = existing?.id || `phone_${phone.replace(/\D/g, '')}`;
      const alias =
        existing?.alias ||
        (typeof body.alias === 'string' && body.alias.trim() ? body.alias.trim().slice(0, 25) : `VIP_${phone.slice(-4)}`);
      const gender = existing?.gender || (body.gender === 'female' ? 'female' : 'male');
      const avatarUrl =
        existing?.avatarUrl ||
        (typeof body.avatarUrl === 'string' && body.avatarUrl.startsWith('/avatars/')
          ? body.avatarUrl
          : '/avatars/male_m1.jpg');

      const nextUser: DbUser = {
        id,
        email: existing?.email || null,
        phone,
        alias,
        avatarUrl,
        gender,
        authProvider: 'phone',
        passwordHash: existing?.passwordHash || null,
        gamesPlayed: existing?.gamesPlayed || 0,
        gamesWon: existing?.gamesWon || 0,
        bhabhiCount: existing?.bhabhiCount || 0,
        guestGamesPlayed: 0,
        isVerified: true,
        createdAt: existing?.createdAt || new Date(),
        updatedAt: new Date(),
      };

      const saved = await upsertUser(nextUser);
      const token = signSessionToken(saved.id, 'phone', 'user');
      const res = NextResponse.json({
        success: true,
        user: sanitizeUser(saved),
        sessionToken: token,
      });
      attachSessionCookie(res, req, USER_SESSION_COOKIE, token);
      return res;
    }

    // 7. UPDATE PROFILE (Authenticated own profile only)
    if (action === 'UPDATE_PROFILE') {
      const session = getAuthenticatedSession(req);
      if (!session) {
        return NextResponse.json({ success: false, error: 'Authentication required' }, { status: 401 });
      }

      const existing = await findUserById(session.sub);
      if (!existing) {
        return NextResponse.json({ success: false, error: 'Account not found' }, { status: 404 });
      }

      const alias =
        typeof body.alias === 'string' && body.alias.trim().length >= 2
          ? body.alias.trim().slice(0, 25)
          : existing.alias;
      const gender = body.gender === 'female' ? 'female' : body.gender === 'male' ? 'male' : existing.gender;
      const avatarUrl =
        typeof body.avatarUrl === 'string' && body.avatarUrl.trim()
          ? body.avatarUrl.trim()
          : existing.avatarUrl;

      const updated = await upsertUser({
        ...existing,
        alias,
        gender,
        avatarUrl,
        updatedAt: new Date(),
      });

      return NextResponse.json({ success: true, user: sanitizeUser(updated) });
    }

    // 8. SET PASSWORD (Authenticated non-guest account only)
    if (action === 'SET_PASSWORD') {
      const session = getAuthenticatedSession(req);
      if (!session) {
        return NextResponse.json({ success: false, error: 'Please sign in before setting a password.' }, { status: 401 });
      }

      const existing = await findUserById(session.sub);
      if (!existing || existing.authProvider === 'guest') {
        return NextResponse.json(
          { success: false, error: 'Sign in with Google, Email, or Phone before setting a password.' },
          { status: 403 }
        );
      }

      const password = typeof body.password === 'string' ? body.password : '';
      if (password.length < 8) {
        return NextResponse.json({ success: false, error: 'Password must be at least 8 characters.' }, { status: 400 });
      }

      const updated = await upsertUser({
        ...existing,
        passwordHash: hashPasswordScrypt(password),
        updatedAt: new Date(),
      });

      return NextResponse.json({
        success: true,
        user: sanitizeUser(updated),
        message: 'Password saved successfully.',
      });
    }

    // 9. RECORD GAME STATS (Verified against authenticated session & server room state when provided)
    if (action === 'RECORD_GAME_STATS') {
      const session = getAuthenticatedSession(req);
      if (!session) {
        return NextResponse.json({ success: false, error: 'Session required to record stats.' }, { status: 401 });
      }

      const existing = await findUserById(session.sub);
      if (!existing) {
        return NextResponse.json({ success: false, error: 'User not found' }, { status: 404 });
      }

      const roomId = typeof body.roomId === 'string' ? body.roomId : '';
      let isSafe = Boolean(body.isSafe);
      let isBhabhi = Boolean(body.isBhabhi);

      if (roomId) {
        const roomSession = activeRooms.get(roomId);
        if (roomSession) {
          if (roomSession.state.status !== 'game_over') {
            return NextResponse.json({ success: false, error: 'Match is not finished.' }, { status: 400 });
          }
          const roundKey = `${roomId}:${roomSession.state.roundNumber}:${existing.id}`;
          if (recordedRounds.has(roundKey)) {
            return NextResponse.json({ success: true, user: sanitizeUser(existing), alreadyRecorded: true });
          }
          const serverPlayer = roomSession.playersPrivate.get(existing.id);
          if (serverPlayer) {
            isSafe = Boolean(serverPlayer.isSafe);
            isBhabhi = Boolean(serverPlayer.isBhabhi || roomSession.state.bhabhiPlayerId === existing.id);
          }
          recordedRounds.add(roundKey);
        }
      }

      const isGuest = existing.authProvider === 'guest';
      const updated = await upsertUser({
        ...existing,
        gamesPlayed: (existing.gamesPlayed || 0) + 1,
        gamesWon: isSafe ? (existing.gamesWon || 0) + 1 : existing.gamesWon || 0,
        bhabhiCount: isBhabhi ? (existing.bhabhiCount || 0) + 1 : existing.bhabhiCount || 0,
        guestGamesPlayed: isGuest ? (existing.guestGamesPlayed || 0) + 1 : existing.guestGamesPlayed || 0,
        updatedAt: new Date(),
      });

      return NextResponse.json({ success: true, user: sanitizeUser(updated) });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    console.error('Auth endpoint error:', err);
    return NextResponse.json({ success: false, error: 'Authentication request failed' }, { status: 500 });
  }
}
