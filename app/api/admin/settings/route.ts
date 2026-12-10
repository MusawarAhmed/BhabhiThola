import { NextResponse } from 'next/server';
import { db, ensureTablesExist } from '@/lib/db';
import { siteSettings, users, rooms } from '@/lib/db/schema';
import { sql as dSql } from 'drizzle-orm';
import {
  ThemeId,
  DEFAULT_ANIMATION_SETTINGS,
  DEFAULT_SITE_EVENT,
  DEFAULT_CARD_DESIGN,
  DEFAULT_SITE_LANGUAGE,
  CASINO_THEMES,
  CardDesignSettings,
  SiteLanguage,
} from '@/lib/theme/types';
import {
  ADMIN_SESSION_COOKIE,
  attachSessionCookie,
  clearSessionCookie,
  extractTokenFromRequest,
  hashPasswordScrypt,
  signSessionToken,
  timingSafeStringEqual,
  verifyPasswordScrypt,
  verifySessionToken,
} from '@/lib/auth/session';

export const dynamic = 'force-dynamic';

declare global {
  // eslint-disable-next-line no-var
  var __bhabhi_admin_passkey_hash: string | undefined;
}

// Server in-memory settings cache
let cachedThemeId: ThemeId = 'emerald';
let cachedAnimationSettings = DEFAULT_ANIMATION_SETTINGS;
let cachedActiveEvent = DEFAULT_SITE_EVENT;
let cachedCardDesign: CardDesignSettings = DEFAULT_CARD_DESIGN;
let cachedLanguage: SiteLanguage = DEFAULT_SITE_LANGUAGE;
let cachedUpdatedAt = Date.now();

const VALID_DECK_STYLES = new Set([
  'noir-gold',
  'mughal-gold',
  'vintage-ivory',
  'midnight-sapphire',
  'obsidian-gold',
  'classic-bicycle',
  'royal-gold',
  'cyber-neon',
]);

const VALID_BACK_STYLES = new Set([
  'noir-art-deco',
  'mughal-lattice',
  'vintage-navy-cartouche',
  'sapphire-baroque',
  'obsidian-mandala',
  'lattice-pattern',
  'imperial-ruby',
  'cyber-holo',
]);

const VALID_LANGUAGES = new Set(['en', 'ur', 'hi', 'pa', 'ar', 'es']);
const VALID_CARD_FINISHES = new Set(['linen', 'foil-edge', 'matte']);
const VALID_FELT_MARKINGS = new Set(['classic', 'ornate', 'clean']);

function sanitizeCardDesign(raw: any): CardDesignSettings {
  return {
    deckStyle: VALID_DECK_STYLES.has(raw?.deckStyle) ? raw.deckStyle : DEFAULT_CARD_DESIGN.deckStyle,
    backStyle: VALID_BACK_STYLES.has(raw?.backStyle) ? raw.backStyle : DEFAULT_CARD_DESIGN.backStyle,
    cornerRankSize: raw?.cornerRankSize === 'large' ? 'large' : 'normal',
    courtArtStyle: raw?.courtArtStyle === 'minimal-vector' ? 'minimal-vector' : 'vintage-illustrated',
    cardFinish: VALID_CARD_FINISHES.has(raw?.cardFinish) ? raw.cardFinish : 'linen',
    fourColorSuits: Boolean(raw?.fourColorSuits),
  };
}

function sanitizeAnimationSettings(raw: any) {
  const dealStyle =
    raw?.dealStyle === 'casino-pitch' || raw?.dealStyle === 'tactile-snap'
      ? raw.dealStyle
      : 'smooth-ribbon';
  const ambientGlow =
    raw?.ambientGlow === 'subtle' || raw?.ambientGlow === 'cinematic'
      ? raw.ambientGlow
      : 'vibrant';
  const cardLanding =
    raw?.cardLanding === 'spring-bounce' || raw?.cardLanding === 'flat-snap'
      ? raw.cardLanding
      : 'perspective-tilt';
  const soundPack =
    raw?.soundPack === 'minimal-bell' || raw?.soundPack === 'muted'
      ? raw.soundPack
      : 'classic-vegas';
  const feltMarkingStyle = VALID_FELT_MARKINGS.has(raw?.feltMarkingStyle)
    ? raw.feltMarkingStyle
    : 'classic';
  const rawLabel = typeof raw?.parlorLabel === 'string' ? raw.parlorLabel : '';
  const cleanedLabel =
    rawLabel
      .replace(/[^\w\s·•\-&']/g, '')
      .trim()
      .slice(0, 36) || DEFAULT_ANIMATION_SETTINGS.parlorLabel;

  return {
    dealStyle,
    ambientGlow,
    cardLanding,
    soundPack,
    feltMarkingStyle,
    parlorLabel: cleanedLabel,
  };
}

function sanitizeEvent(raw: any) {
  if (!raw || typeof raw !== 'object') return DEFAULT_SITE_EVENT;
  const glowColor =
    raw.glowColor === 'emerald' ||
    raw.glowColor === 'rose' ||
    raw.glowColor === 'cyan' ||
    raw.glowColor === 'purple'
      ? raw.glowColor
      : 'gold';
  return {
    id: typeof raw.id === 'string' ? raw.id.slice(0, 48) : 'event_' + Date.now(),
    title: typeof raw.title === 'string' ? raw.title.trim().slice(0, 90) : DEFAULT_SITE_EVENT.title,
    tag: typeof raw.tag === 'string' ? raw.tag.trim().slice(0, 20) : DEFAULT_SITE_EVENT.tag,
    description:
      typeof raw.description === 'string'
        ? raw.description.trim().slice(0, 180)
        : DEFAULT_SITE_EVENT.description,
    glowColor,
    isActive: Boolean(raw.isActive),
    linkText: typeof raw.linkText === 'string' ? raw.linkText.trim().slice(0, 24) : 'JOIN TABLE',
  };
}

async function getStoredAdminPasskeyHash(): Promise<string | null> {
  if (globalThis.__bhabhi_admin_passkey_hash) {
    return globalThis.__bhabhi_admin_passkey_hash;
  }
  if (db) {
    try {
      const rows = await db.select().from(siteSettings);
      const row = rows.find((r) => r.key === 'admin_passkey_hash');
      if (row && row.value && typeof (row.value as any).hash === 'string') {
        const storedHash: string = (row.value as any).hash;
        globalThis.__bhabhi_admin_passkey_hash = storedHash;
        return storedHash;
      }
    } catch {}
  }
  return null;
}

async function verifyAdminCredential(candidate: string | null | undefined): Promise<{
  ok: boolean;
  needsSetup: boolean;
}> {
  const envPasskey = process.env.ADMIN_PASSKEY?.trim();
  if (envPasskey) {
    if (!candidate) return { ok: false, needsSetup: false };
    return {
      ok: timingSafeStringEqual(candidate, envPasskey),
      needsSetup: false,
    };
  }

  const storedHash = await getStoredAdminPasskeyHash();
  if (!storedHash) {
    return { ok: false, needsSetup: true };
  }
  if (!candidate) return { ok: false, needsSetup: false };
  return {
    ok: verifyPasswordScrypt(candidate, storedHash),
    needsSetup: false,
  };
}

function isAdminTokenAuthorized(req: Request): boolean {
  const token = extractTokenFromRequest(req, ADMIN_SESSION_COOKIE);
  const payload = verifySessionToken(token);
  return Boolean(payload && payload.role === 'admin');
}

export async function GET(req: Request) {
  try {
    await ensureTablesExist();

    if (db) {
      try {
        const rows = await db.select().from(siteSettings);
        for (const row of rows) {
          if (row.key === 'theme' && row.value && (row.value as any).themeId) {
            cachedThemeId = (row.value as any).themeId;
          }
          if (row.key === 'animations' && row.value) {
            cachedAnimationSettings = row.value as any;
          }
          if (row.key === 'event' && row.value !== undefined) {
            cachedActiveEvent = row.value as any;
          }
          if (row.key === 'card_design' && row.value) {
            cachedCardDesign = row.value as any;
          }
          if (row.key === 'language' && row.value && (row.value as any).language) {
            cachedLanguage = (row.value as any).language;
          }
          if (row.key === 'admin_passkey_hash' && row.value && typeof (row.value as any).hash === 'string') {
            globalThis.__bhabhi_admin_passkey_hash = (row.value as any).hash;
          }
        }
      } catch (dbErr) {
        console.warn('DB read settings fallback to cache:', dbErr);
      }
    }

    const envPasskey = process.env.ADMIN_PASSKEY?.trim();
    const storedHash = await getStoredAdminPasskeyHash();
    const needsSetup = !envPasskey && !storedHash;
    const isAdmin = isAdminTokenAuthorized(req);

    let stats: { totalUsers: number; totalRooms: number; totalGamesPlayed: number } | undefined;
    if (isAdmin) {
      let totalUsers = 0;
      let totalRooms = 0;
      let totalGamesPlayed = 0;

      if (db) {
        try {
          const [uCount] = await db.select({ count: dSql<number>`count(*)` }).from(users);
          const [rCount] = await db.select({ count: dSql<number>`count(*)` }).from(rooms);
          const [gSum] = await db.select({ sum: dSql<number>`coalesce(sum(games_played), 0)` }).from(users);

          totalUsers = Number(uCount?.count || 0);
          totalRooms = Number(rCount?.count || 0);
          totalGamesPlayed = Number(gSum?.sum || 0);
        } catch {}
      }
      stats = { totalUsers, totalRooms, totalGamesPlayed };
    }

    return NextResponse.json({
      success: true,
      themeId: cachedThemeId,
      animationSettings: cachedAnimationSettings,
      activeEvent: cachedActiveEvent,
      cardDesign: cachedCardDesign,
      language: cachedLanguage,
      updatedAt: cachedUpdatedAt,
      adminAuthStatus: {
        isAdmin,
        needsSetup,
      },
      ...(stats ? { stats } : {}),
    });
  } catch {
    return NextResponse.json({
      success: true,
      themeId: cachedThemeId,
      animationSettings: cachedAnimationSettings,
      activeEvent: cachedActiveEvent,
      cardDesign: cachedCardDesign,
      language: cachedLanguage,
      updatedAt: cachedUpdatedAt,
      adminAuthStatus: {
        isAdmin: false,
        needsSetup: !process.env.ADMIN_PASSKEY && !globalThis.__bhabhi_admin_passkey_hash,
      },
    });
  }
}

export async function POST(req: Request) {
  try {
    await ensureTablesExist();
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === 'ADMIN_LOGOUT') {
      const res = NextResponse.json({ success: true, message: 'Director studio locked.' });
      clearSessionCookie(res, req, ADMIN_SESSION_COOKIE);
      return res;
    }

    // First-run Director Passkey initialization (only allowed when no env passkey & no configured passkey exist)
    if (action === 'SETUP_ADMIN_PASSKEY') {
      const envPasskey = process.env.ADMIN_PASSKEY?.trim();
      const existingHash = await getStoredAdminPasskeyHash();
      if (envPasskey || existingHash) {
        return NextResponse.json(
          { success: false, error: 'Director passkey is already configured.' },
          { status: 403 }
        );
      }

      const passkey = typeof body.passkey === 'string' ? body.passkey.trim() : '';
      if (passkey.length < 8) {
        return NextResponse.json(
          { success: false, error: 'Passkey must be at least 8 characters long.' },
          { status: 400 }
        );
      }

      const hash = hashPasswordScrypt(passkey);
      globalThis.__bhabhi_admin_passkey_hash = hash;

      if (db) {
        try {
          await db
            .insert(siteSettings)
            .values({ key: 'admin_passkey_hash', value: { hash }, updatedAt: new Date() })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value: { hash }, updatedAt: new Date() },
            });
        } catch (dbErr) {
          console.warn('DB save admin passkey hash warning:', dbErr);
        }
      }

      const token = signSessionToken('admin_director', 'passkey', 'admin', 60 * 60 * 12);
      const res = NextResponse.json({
        success: true,
        adminToken: token,
        message: 'Director passkey initialized.',
      });
      attachSessionCookie(res, req, ADMIN_SESSION_COOKIE, token, 60 * 60 * 12);
      return res;
    }

    const candidatePasskey = req.headers.get('x-admin-key') || body.adminPasskey;

    if (action === 'VERIFY_KEY') {
      const check = await verifyAdminCredential(candidatePasskey);
      if (check.needsSetup) {
        return NextResponse.json(
          { success: false, needsSetup: true, error: 'Set an administrator passkey to initialize the studio.' },
          { status: 403 }
        );
      }
      if (check.ok) {
        const token = signSessionToken('admin_director', 'passkey', 'admin', 60 * 60 * 12);
        const res = NextResponse.json({
          success: true,
          adminToken: token,
          message: 'Admin authenticated',
        });
        attachSessionCookie(res, req, ADMIN_SESSION_COOKIE, token, 60 * 60 * 12);
        return res;
      }
      return NextResponse.json({ success: false, error: 'Invalid administrator passkey.' }, { status: 401 });
    }

    // All mutations require either a valid signed admin session token OR valid passkey credential
    const hasValidSession = isAdminTokenAuthorized(req);
    if (!hasValidSession) {
      const check = await verifyAdminCredential(candidatePasskey);
      if (!check.ok) {
        return NextResponse.json({ success: false, error: 'Unauthorized: Administrator sign-in required' }, { status: 401 });
      }
    }

    // 1. UPDATE THEME
    if (action === 'UPDATE_THEME') {
      const newThemeId = body.themeId as ThemeId;
      if (!CASINO_THEMES[newThemeId]) {
        return NextResponse.json({ success: false, error: 'Invalid theme ID' }, { status: 400 });
      }
      cachedThemeId = newThemeId;
      cachedUpdatedAt = Date.now();

      if (db) {
        try {
          await db
            .insert(siteSettings)
            .values({ key: 'theme', value: { themeId: newThemeId }, updatedAt: new Date() })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value: { themeId: newThemeId }, updatedAt: new Date() },
            });
        } catch (dbErr) {
          console.warn('DB save theme error:', dbErr);
        }
      }

      return NextResponse.json({ success: true, themeId: newThemeId, updatedAt: cachedUpdatedAt });
    }

    // 2. UPDATE ANIMATIONS
    if (action === 'UPDATE_ANIMATIONS') {
      const newSettings = sanitizeAnimationSettings(body.animationSettings);
      cachedAnimationSettings = newSettings;
      cachedUpdatedAt = Date.now();

      if (db) {
        try {
          await db
            .insert(siteSettings)
            .values({ key: 'animations', value: newSettings, updatedAt: new Date() })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value: newSettings, updatedAt: new Date() },
            });
        } catch (dbErr) {
          console.warn('DB save animations error:', dbErr);
        }
      }

      return NextResponse.json({ success: true, animationSettings: newSettings, updatedAt: cachedUpdatedAt });
    }

    // 3. UPDATE EVENT BANNER
    if (action === 'UPDATE_EVENT') {
      const newEvent = sanitizeEvent(body.event);
      cachedActiveEvent = newEvent;
      cachedUpdatedAt = Date.now();

      if (db) {
        try {
          await db
            .insert(siteSettings)
            .values({ key: 'event', value: newEvent, updatedAt: new Date() })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value: newEvent, updatedAt: new Date() },
            });
        } catch (dbErr) {
          console.warn('DB save event error:', dbErr);
        }
      }

      return NextResponse.json({ success: true, activeEvent: newEvent, updatedAt: cachedUpdatedAt });
    }

    // 4. UPDATE CARD DESIGN
    if (action === 'UPDATE_CARD_DESIGN') {
      const newDesign = sanitizeCardDesign(body.cardDesign);
      cachedCardDesign = newDesign;
      cachedUpdatedAt = Date.now();

      if (db) {
        try {
          await db
            .insert(siteSettings)
            .values({ key: 'card_design', value: newDesign, updatedAt: new Date() })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value: newDesign, updatedAt: new Date() },
            });
        } catch (dbErr) {
          console.warn('DB save card design error:', dbErr);
        }
      }

      return NextResponse.json({ success: true, cardDesign: newDesign, updatedAt: cachedUpdatedAt });
    }

    // 5. UPDATE SITE LANGUAGE
    if (action === 'UPDATE_LANGUAGE') {
      const newLang = VALID_LANGUAGES.has(body.language) ? (body.language as SiteLanguage) : DEFAULT_SITE_LANGUAGE;
      cachedLanguage = newLang;
      cachedUpdatedAt = Date.now();

      if (db) {
        try {
          await db
            .insert(siteSettings)
            .values({ key: 'language', value: { language: newLang }, updatedAt: new Date() })
            .onConflictDoUpdate({
              target: siteSettings.key,
              set: { value: { language: newLang }, updatedAt: new Date() },
            });
        } catch (dbErr) {
          console.warn('DB save language error:', dbErr);
        }
      }

      return NextResponse.json({ success: true, language: newLang, updatedAt: cachedUpdatedAt });
    }

    // 6. UPDATE ALL SETTINGS IN ONE MASTER SAVE (Global Apply)
    if (action === 'UPDATE_ALL_SETTINGS') {
      const { themeId, animationSettings, activeEvent, cardDesign, language } = body;

      if (themeId && CASINO_THEMES[themeId as ThemeId]) cachedThemeId = themeId;
      if (animationSettings) cachedAnimationSettings = sanitizeAnimationSettings(animationSettings);
      if (activeEvent !== undefined) cachedActiveEvent = sanitizeEvent(activeEvent);
      if (cardDesign) cachedCardDesign = sanitizeCardDesign(cardDesign);
      if (language && VALID_LANGUAGES.has(language)) cachedLanguage = language;
      cachedUpdatedAt = Date.now();

      if (db) {
        try {
          const updates = [
            { key: 'theme', value: { themeId: cachedThemeId } },
            { key: 'animations', value: cachedAnimationSettings },
            { key: 'event', value: cachedActiveEvent },
            { key: 'card_design', value: cachedCardDesign },
            { key: 'language', value: { language: cachedLanguage } },
          ];

          for (const item of updates) {
            await db
              .insert(siteSettings)
              .values({ key: item.key, value: item.value, updatedAt: new Date() })
              .onConflictDoUpdate({
                target: siteSettings.key,
                set: { value: item.value, updatedAt: new Date() },
              });
          }
        } catch (dbErr) {
          console.warn('DB batch save error:', dbErr);
        }
      }

      return NextResponse.json({
        success: true,
        themeId: cachedThemeId,
        animationSettings: cachedAnimationSettings,
        activeEvent: cachedActiveEvent,
        cardDesign: cachedCardDesign,
        language: cachedLanguage,
        updatedAt: cachedUpdatedAt,
        message: 'All settings updated and synchronized.',
      });
    }

    return NextResponse.json({ success: false, error: 'Unknown action' }, { status: 400 });
  } catch (err: any) {
    console.error('Admin settings POST error:', err);
    return NextResponse.json({ success: false, error: 'Failed to update studio settings' }, { status: 500 });
  }
}
