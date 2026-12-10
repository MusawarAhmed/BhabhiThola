'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import Link from 'next/link';
import {
  Crown,
  Sparkles,
  Lock,
  Palette,
  Play,
  Flame,
  Radio,
  BarChart3,
  Check,
  RefreshCw,
  ArrowLeft,
  Volume2,
  Layers,
  Users,
  Trophy,
  Zap,
  Globe,
  Eye,
  RotateCw,
  KeyRound,
  Sliders,
  Edit3,
  PlusCircle,
  X,
} from 'lucide-react';
import {
  ThemeId,
  AnimationSettings,
  SiteEvent,
  CardDeckStyle,
  CardBackStyle,
  CardFinishStyle,
  FeltMarkingStyle,
  SiteLanguage,
  CardDesignSettings,
  CASINO_THEMES,
  CARD_BACK_OPTIONS,
  DEFAULT_SITE_EVENT,
  getEventBannerTheme,
} from '@/lib/theme/types';
import { useTheme } from '@/lib/theme/theme-context';
import { CardView, OrnateSuitSvg, StyledSuitSvg, HeraldicCourtSvg } from '@/components/CardView';
import { TRANSLATIONS, LANGUAGE_LABELS } from '@/lib/i18n';
import { Card } from '@/lib/types/game';
import { playTableSound } from '@/lib/audio/sound-fx';

const DUMMY_PREVIEW_TRICK: Card[] = [
  { id: 'c_as', suit: 'SPADES', rank: 'A', value: 14 },
  { id: 'c_kh', suit: 'HEARTS', rank: 'K', value: 13 },
  { id: 'c_qd', suit: 'DIAMONDS', rank: 'Q', value: 12 },
  { id: 'c_jc', suit: 'CLUBS', rank: 'J', value: 11 },
];

const DUMMY_HAND_FAN: Card[] = [
  { id: 'hf_as', suit: 'SPADES', rank: 'A', value: 14 },
  { id: 'hf_10s', suit: 'SPADES', rank: '10', value: 10 },
  { id: 'hf_kh', suit: 'HEARTS', rank: 'K', value: 13 },
  { id: 'hf_qd', suit: 'DIAMONDS', rank: 'Q', value: 12 },
  { id: 'hf_7d', suit: 'DIAMONDS', rank: '7', value: 7 },
  { id: 'hf_jc', suit: 'CLUBS', rank: 'J', value: 11 },
];

const FULL_RANKS = ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K'];
const ALL_SUITS: ('SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS')[] = ['SPADES', 'HEARTS', 'DIAMONDS', 'CLUBS'];

const DECK_CATALOG: {
  id: CardDeckStyle;
  backId: CardBackStyle;
  title: string;
  tag: string;
  desc: string;
  sampleCards: Card[];
}[] = [
  {
    id: 'vintage-ivory',
    backId: 'vintage-navy-cartouche',
    title: 'Antique Parchment',
    tag: 'VICTORIAN',
    desc: 'Warm cream linen faces paired with navy filigree cartouche backs.',
    sampleCards: [
      { id: 'd1_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'd1_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'd1_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'noir-gold',
    backId: 'noir-art-deco',
    title: 'Noir & Gold Foil',
    tag: 'ART DECO',
    desc: 'Obsidian matte card faces paired with geometric gold labyrinth backs.',
    sampleCards: [
      { id: 'ng_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'ng_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'ng_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'mughal-gold',
    backId: 'mughal-lattice',
    title: 'Mughal Court Gold',
    tag: 'ROYAL JAALI',
    desc: 'Deep espresso card stock with warm champagne gold court artwork.',
    sampleCards: [
      { id: 'mg_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'mg_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'mg_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'midnight-sapphire',
    backId: 'sapphire-baroque',
    title: 'Midnight Sapphire',
    tag: 'FILIGREE NAVY',
    desc: 'Deep navy card stock with gold filigree pips and diamond-crest backs.',
    sampleCards: [
      { id: 'd2_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'd2_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'd2_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'obsidian-gold',
    backId: 'obsidian-mandala',
    title: 'Stealth Obsidian',
    tag: 'CROWN FOIL',
    desc: 'Matte carbon faces with crimson ruby hearts and gold crown mandala backs.',
    sampleCards: [
      { id: 'd3_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'd3_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'd3_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'classic-bicycle',
    backId: 'lattice-pattern',
    title: 'Classic Linen White',
    tag: 'TOURNAMENT',
    desc: 'Crisp tournament white stock with high-contrast red & slate vector pips.',
    sampleCards: [
      { id: 'd4_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'd4_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'd4_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'royal-gold',
    backId: 'imperial-ruby',
    title: 'Imperial Ruby Crown',
    tag: 'RUBY EDITION',
    desc: 'Velvet obsidian card faces paired with deep ruby-and-gold backs.',
    sampleCards: [
      { id: 'rg_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'rg_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'rg_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
  {
    id: 'cyber-neon',
    backId: 'cyber-holo',
    title: 'Synthwave Neon',
    tag: 'PRISM',
    desc: 'Ultraviolet dark faces with cyan & rose vector pips and prism backs.',
    sampleCards: [
      { id: 'cy_a', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'cy_k', suit: 'SPADES', rank: 'K', value: 13 },
      { id: 'cy_q', suit: 'SPADES', rank: 'Q', value: 12 },
    ],
  },
];

export default function AdminDashboardPage() {
  const {
    themeId,
    animationSettings,
    activeEvent,
    cardDesign,
    language,
    setThemeId,
    setAnimationSettings,
    setActiveEvent,
    setCardDesign,
    setLanguage,
  } = useTheme();

  // Admin Auth State (token stored strictly in memory; cookie managed HttpOnly by server)
  const [isAdminAuth, setIsAdminAuth] = useState(false);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [isCheckingSession, setIsCheckingSession] = useState(true);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [passkeyInput, setPasskeyInput] = useState('');
  const [confirmPasskeyInput, setConfirmPasskeyInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);

  const [activeTab, setActiveTab] = useState<'cards' | 'builder' | 'instances' | 'themes' | 'animations' | 'language' | 'events' | 'metrics'>('cards');

  // Table & Felt Draft
  const [selectedTheme, setSelectedTheme] = useState<ThemeId>(themeId);
  const [parlorLabel, setParlorLabel] = useState<string>(
    animationSettings.parlorLabel || 'BHABHI THOLA · GRAND PARLOR'
  );
  const [feltMarkingStyle, setFeltMarkingStyle] = useState<FeltMarkingStyle>(
    animationSettings.feltMarkingStyle || 'classic'
  );

  // Card Craftsmanship Draft
  const [deckStyle, setDeckStyle] = useState<CardDeckStyle>(cardDesign?.deckStyle || 'vintage-ivory');
  const [backStyle, setBackStyle] = useState<CardBackStyle>(cardDesign?.backStyle || 'vintage-navy-cartouche');
  const [cornerRankSize, setCornerRankSize] = useState<'normal' | 'large'>(
    cardDesign?.cornerRankSize || 'normal'
  );
  const [courtArtStyle, setCourtArtStyle] = useState<'vintage-illustrated' | 'minimal-vector'>(
    cardDesign?.courtArtStyle || 'vintage-illustrated'
  );
  const [cardFinish, setCardFinish] = useState<CardFinishStyle>(cardDesign?.cardFinish || 'linen');
  const [fourColorSuits, setFourColorSuits] = useState<boolean>(Boolean(cardDesign?.fourColorSuits));

  // Custom Card Inspector State
  const [activeEditingDeckId, setActiveEditingDeckId] = useState<CardDeckStyle>('vintage-ivory');
  const [customCardOverrides, setCustomCardOverrides] = useState<
    Record<
      string,
      {
        rank?: string;
        suitSymbol?: string;
        styleVariant?: 'classic' | 'ornate' | 'art-deco' | 'minimal' | 'crowned';
        showBorder?: boolean;
        borderStyle?: 'double' | 'hairline' | 'filigree' | 'none';
        tint?: string;
        cardFaceColor?: string;
        scale?: number;
        offsetX?: number;
        offsetY?: number;
      }
    >
  >({});
  const [editingCardKey, setEditingCardKey] = useState<string | null>(null);
  const [editModalTab, setEditModalTab] = useState<'style' | 'border' | 'position' | 'color' | 'typography'>('style');
  const [editCardRankInput, setEditCardRankInput] = useState('A');
  const [editCardSuitSymbol, setEditCardSuitSymbol] = useState('SPADES');
  const [editCardStyleVariant, setEditCardStyleVariant] = useState<
    'classic' | 'ornate' | 'art-deco' | 'minimal' | 'crowned'
  >('classic');
  const [editShowBorder, setEditShowBorder] = useState(true);
  const [editBorderStyle, setEditBorderStyle] = useState<'double' | 'hairline' | 'filigree' | 'none'>('double');
  const [editCardTintInput, setEditCardTintInput] = useState('');
  const [editCardFaceColor, setEditCardFaceColor] = useState('');
  const [editCardScale, setEditCardScale] = useState(1.0);
  const [editCardOffsetX, setEditCardOffsetX] = useState(0);
  const [editCardOffsetY, setEditCardOffsetY] = useState(0);
  const [editShowGrid, setEditShowGrid] = useState(true);

  // Language & Motion Draft
  const [siteLang, setSiteLang] = useState<SiteLanguage>(language || 'en');
  const [animState, setAnimState] = useState<AnimationSettings>(animationSettings);

  // Broadcast Banner Draft
  const [eventTitle, setEventTitle] = useState(activeEvent?.title || DEFAULT_SITE_EVENT.title);
  const [eventTag, setEventTag] = useState(activeEvent?.tag || DEFAULT_SITE_EVENT.tag);
  const [eventDesc, setEventDesc] = useState(activeEvent?.description || DEFAULT_SITE_EVENT.description);
  const [eventGlow, setEventGlow] = useState<SiteEvent['glowColor']>(
    activeEvent?.glowColor || DEFAULT_SITE_EVENT.glowColor
  );
  const [eventActive, setEventActive] = useState(activeEvent?.isActive ?? true);

  // Live Preview Controls
  const [previewStageMode, setPreviewStageMode] = useState<'table' | 'hand'>('table');
  const [previewFlipped, setPreviewFlipped] = useState(false);
  const [previewDealing, setPreviewDealing] = useState(false);
  const [previewThola, setPreviewThola] = useState(false);

  const [dbStats, setDbStats] = useState({ totalUsers: 0, totalRooms: 0, totalGamesPlayed: 0 });
  const [saveStatus, setSaveStatus] = useState<string | null>(null);
  const [isSavingAll, setIsSavingAll] = useState(false);

  const isDraftInitializedRef = useRef(false);

  const getAdminHeaders = useCallback((): Record<string, string> => {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (adminToken) {
      headers['Authorization'] = `Bearer ${adminToken}`;
    }
    return headers;
  }, [adminToken]);

  const loadAdminBootstrap = useCallback(
    async (explicitToken?: string | null) => {
      try {
        const headers: Record<string, string> = {};
        const tok = explicitToken ?? adminToken;
        if (tok) headers['Authorization'] = `Bearer ${tok}`;

        const res = await fetch('/api/admin/settings', {
          headers,
          credentials: 'include',
        });
        const d = await res.json();
        if (d.success) {
          if (d.adminAuthStatus) {
            setIsAdminAuth(Boolean(d.adminAuthStatus.isAdmin));
            setNeedsSetup(Boolean(d.adminAuthStatus.needsSetup));
          }
          if (d.stats) {
            setDbStats(d.stats);
          }
          if (!isDraftInitializedRef.current) {
            if (d.themeId) setSelectedTheme(d.themeId);
            if (d.cardDesign) {
              setDeckStyle(d.cardDesign.deckStyle || 'vintage-ivory');
              setBackStyle(d.cardDesign.backStyle || 'vintage-navy-cartouche');
              setCornerRankSize(d.cardDesign.cornerRankSize === 'large' ? 'large' : 'normal');
              setCourtArtStyle(
                d.cardDesign.courtArtStyle === 'minimal-vector' ? 'minimal-vector' : 'vintage-illustrated'
              );
              setCardFinish(d.cardDesign.cardFinish || 'linen');
              setFourColorSuits(Boolean(d.cardDesign.fourColorSuits));
              if (d.cardDesign.customOverrides) {
                setCustomCardOverrides(d.cardDesign.customOverrides);
              }
            }
            if (d.language) setSiteLang(d.language);
            if (d.animationSettings) {
              setAnimState(d.animationSettings);
              if (d.animationSettings.parlorLabel) setParlorLabel(d.animationSettings.parlorLabel);
              if (d.animationSettings.feltMarkingStyle) {
                setFeltMarkingStyle(d.animationSettings.feltMarkingStyle);
              }
            }
            if (d.activeEvent) {
              setEventTitle(d.activeEvent.title);
              setEventTag(d.activeEvent.tag);
              setEventDesc(d.activeEvent.description);
              setEventGlow(d.activeEvent.glowColor);
              setEventActive(d.activeEvent.isActive);
            }
            isDraftInitializedRef.current = true;
          }
        }
      } catch {
      } finally {
        setIsCheckingSession(false);
      }
    },
    [adminToken]
  );

  useEffect(() => {
    loadAdminBootstrap();
  }, [loadAdminBootstrap]);

  const handleSetupPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (passkeyInput.trim().length < 8) {
      setAuthError('Passkey must be at least 8 characters long.');
      return;
    }
    if (passkeyInput !== confirmPasskeyInput) {
      setAuthError('Passkeys do not match.');
      return;
    }

    setIsVerifying(true);
    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ action: 'SETUP_ADMIN_PASSKEY', passkey: passkeyInput.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        const tok = data.adminToken || null;
        setAdminToken(tok);
        setNeedsSetup(false);
        setIsAdminAuth(true);
        setPasskeyInput('');
        setConfirmPasskeyInput('');
        await loadAdminBootstrap(tok);
      } else {
        setAuthError(data.error || 'Could not initialize director passkey.');
      }
    } catch (err: any) {
      setAuthError('Connection failed: ' + err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleVerifyPasskey = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setIsVerifying(true);

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-admin-key': passkeyInput.trim() },
        credentials: 'include',
        body: JSON.stringify({ action: 'VERIFY_KEY', adminPasskey: passkeyInput.trim() }),
      });
      const data = await res.json();
      if (data.success) {
        const tok = data.adminToken || null;
        setAdminToken(tok);
        setIsAdminAuth(true);
        setPasskeyInput('');
        await loadAdminBootstrap(tok);
      } else {
        if (data.needsSetup) setNeedsSetup(true);
        setAuthError(data.error || 'Invalid administrator passkey.');
      }
    } catch (err: any) {
      setAuthError('Connection failed: ' + err.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleLockStudio = async () => {
    try {
      await fetch('/api/admin/settings', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify({ action: 'ADMIN_LOGOUT' }),
      });
    } catch {}
    setAdminToken(null);
    setIsAdminAuth(false);
  };

  const handleSaveAllGlobally = async () => {
    setIsSavingAll(true);
    setSaveStatus(null);

    const nextCardDesign: CardDesignSettings = {
      deckStyle,
      backStyle,
      cornerRankSize,
      courtArtStyle,
      cardFinish,
      fourColorSuits,
      customOverrides: customCardOverrides,
    };

    const nextAnimations: AnimationSettings = {
      ...animState,
      parlorLabel: parlorLabel.trim() || 'BHABHI THOLA · GRAND PARLOR',
      feltMarkingStyle,
    };

    const nextEvent: SiteEvent = {
      id: 'event_' + Date.now(),
      title: eventTitle.trim(),
      tag: eventTag.trim(),
      description: eventDesc.trim(),
      glowColor: eventGlow,
      isActive: eventActive,
      linkText: 'JOIN TABLE',
    };

    const payload = {
      action: 'UPDATE_ALL_SETTINGS',
      themeId: selectedTheme,
      cardDesign: nextCardDesign,
      language: siteLang,
      animationSettings: nextAnimations,
      activeEvent: nextEvent,
    };

    try {
      const res = await fetch('/api/admin/settings', {
        method: 'POST',
        headers: getAdminHeaders(),
        credentials: 'include',
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        setThemeId(selectedTheme);
        setCardDesign(data.cardDesign || nextCardDesign);
        setLanguage(siteLang);
        setAnimationSettings(data.animationSettings || nextAnimations);
        setActiveEvent(data.activeEvent || nextEvent);

        setSaveStatus('Custom cards & house style published successfully.');
        setTimeout(() => setSaveStatus(null), 4000);
      } else {
        setSaveStatus('ERROR: ' + (data.error || 'Failed to save settings'));
      }
    } catch (err: any) {
      setSaveStatus('ERROR: ' + err.message);
    } finally {
      setIsSavingAll(false);
    }
  };

  const playSoundTest = (cue: 'card' | 'deal' | 'thola' = 'card', overridePack?: AnimationSettings['soundPack']) => {
    const pack = overridePack ?? animState.soundPack;
    playTableSound(cue, true, pack);
  };

  const currentPreviewTheme = CASINO_THEMES[selectedTheme] || CASINO_THEMES.emerald;
  const currentPreviewT = TRANSLATIONS[siteLang] || TRANSLATIONS.en;
  const currentEventStyle = getEventBannerTheme(eventGlow);

  if (isCheckingSession) {
    return (
      <div className="min-h-screen bg-[#060908] text-slate-300 flex items-center justify-center p-4">
        <div className="flex items-center gap-2 text-sm">
          <RefreshCw className="w-4 h-4 text-casino-gold animate-spin" />
          <span>Loading Director Studio...</span>
        </div>
      </div>
    );
  }

  // ----------------- LOCKED / FIRST-RUN SETUP VIEW -----------------
  if (!isAdminAuth) {
    return (
      <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#102a1d_0%,#060b09_65%,#030504_100%)] text-slate-100 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-[#0b130f]/95 backdrop-blur-xl border border-casino-gold/40 rounded-2xl p-6 sm:p-8 shadow-2xl">
          <div className="text-center mb-6">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-tr from-amber-500 to-amber-300 mx-auto flex items-center justify-center shadow-gold mb-3">
              {needsSetup ? <KeyRound className="w-7 h-7 text-slate-950" /> : <Lock className="w-7 h-7 text-slate-950" />}
            </div>
            <h1 className="text-2xl font-display font-bold text-gold-gradient">
              Director Studio
            </h1>
            <p className="text-xs text-slate-400 mt-1.5">
              {needsSetup
                ? 'First-time setup: create an administrator passkey (minimum 8 characters) to secure studio controls.'
                : 'Enter your administrator passkey to configure house tables, cards, and live announcements.'}
            </p>
          </div>

          {authError && (
            <div className="mb-4 p-3 rounded-xl bg-red-950/80 border border-red-500/60 text-red-200 text-xs text-center">
              {authError}
            </div>
          )}

          {needsSetup ? (
            <form onSubmit={handleSetupPasskey} className="space-y-4">
              <div>
                <label className="block text-xs uppercase font-semibold text-casino-gold mb-1.5">
                  Create Administrator Passkey
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  placeholder="Minimum 8 characters"
                  value={passkeyInput}
                  onChange={(e) => setPasskeyInput(e.target.value)}
                  className="w-full bg-black/55 border border-white/15 focus:border-casino-gold rounded-xl px-4 py-3 text-white text-sm focus:outline-none font-mono"
                  autoFocus
                />
              </div>
              <div>
                <label className="block text-xs uppercase font-semibold text-casino-gold mb-1.5">
                  Confirm Passkey
                </label>
                <input
                  type="password"
                  minLength={8}
                  required
                  placeholder="Re-enter passkey"
                  value={confirmPasskeyInput}
                  onChange={(e) => setConfirmPasskeyInput(e.target.value)}
                  className="w-full bg-black/55 border border-white/15 focus:border-casino-gold rounded-xl px-4 py-3 text-white text-sm focus:outline-none font-mono"
                />
              </div>
              <button
                type="submit"
                disabled={isVerifying}
                className="w-full min-h-[44px] py-3 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-bold uppercase tracking-wider rounded-xl text-xs shadow-gold transition disabled:opacity-50"
              >
                {isVerifying ? 'Initializing Studio...' : 'Set Passkey & Unlock Studio'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleVerifyPasskey} className="space-y-4">
              <div>
                <label className="block text-xs uppercase font-semibold text-casino-gold mb-1.5">
                  Administrator Passkey
                </label>
                <input
                  type="password"
                  placeholder="Enter director passkey"
                  value={passkeyInput}
                  onChange={(e) => setPasskeyInput(e.target.value)}
                  className="w-full bg-black/55 border border-white/15 focus:border-casino-gold rounded-xl px-4 py-3 text-white text-sm focus:outline-none font-mono tracking-wider"
                  autoFocus
                />
              </div>

              <button
                type="submit"
                disabled={isVerifying || !passkeyInput.trim()}
                className="w-full min-h-[44px] py-3 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-bold uppercase tracking-wider rounded-xl text-xs shadow-gold transition disabled:opacity-50"
              >
                {isVerifying ? 'Verifying...' : 'Unlock Director Studio'}
              </button>
            </form>
          )}

          <div className="mt-6 pt-4 border-t border-white/10 text-center">
            <Link
              href="/"
              className="text-xs text-slate-400 hover:text-casino-gold transition inline-flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Return to Lounge
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const landingPreviewClass =
    animState.cardLanding === 'spring-bounce'
      ? 'animate-land-bounce'
      : animState.cardLanding === 'flat-snap'
      ? 'animate-land-snap'
      : 'animate-land-perspective';

  // ----------------- 2-COLUMN DIRECTOR STUDIO -----------------
  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,#0d1b14_0%,#060908_55%,#020303_100%)] text-slate-100 flex flex-col p-3 sm:p-6 lg:p-8">
      {/* Studio Top Bar */}
      <header className="max-w-[1520px] mx-auto w-full flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-5 border-b border-white/10 mb-6">
        <div className="flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-400 to-yellow-200 flex items-center justify-center shadow-gold">
            <Crown className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-display font-bold text-gold-gradient tracking-wide">
              Director Studio
            </h1>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize cards, table craftsmanship, audio feel, and parlor announcements
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-end sm:self-auto flex-wrap">
          <button
            onClick={handleSaveAllGlobally}
            disabled={isSavingAll}
            className="min-h-[40px] flex items-center gap-1.5 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-bold px-4.5 py-2 rounded-xl text-xs shadow-gold transition disabled:opacity-60"
          >
            {isSavingAll ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
            <span>Publish House Settings</span>
          </button>

          <Link
            href="/"
            className="min-h-[40px] flex items-center gap-1.5 bg-white/5 hover:bg-white/10 border border-white/15 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-200 transition"
          >
            <Play className="w-3.5 h-3.5 text-emerald-400" />
            <span>Open Lounge</span>
          </Link>

          <button
            onClick={handleLockStudio}
            className="min-h-[40px] px-3.5 py-2 bg-red-950/60 hover:bg-red-900/75 border border-red-500/40 text-red-200 rounded-xl text-xs font-semibold transition"
          >
            Lock
          </button>
        </div>
      </header>

      {saveStatus && (
        <div
          className={`max-w-[1520px] mx-auto w-full mb-5 px-4 py-3 rounded-xl border text-xs font-semibold text-center ${
            saveStatus.startsWith('ERROR')
              ? 'bg-red-950/90 border-red-500 text-red-200'
              : 'bg-emerald-950/90 border-emerald-500 text-emerald-200'
          }`}
        >
          {saveStatus}
        </div>
      )}

      <div className="max-w-[1520px] mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: STUDIO WORKBENCH */}
        <div className="lg:col-span-7 flex flex-col gap-4">
          <nav className="bg-black/50 border border-white/10 rounded-2xl p-1.5 flex items-center gap-1 overflow-x-auto">
            {[
              { id: 'cards', label: 'Card Studio', icon: Layers },
              { id: 'themes', label: 'Table & Felt', icon: Palette },
              { id: 'animations', label: 'Motion & Audio', icon: Sliders },
              { id: 'language', label: 'Language', icon: Globe },
              { id: 'events', label: 'Broadcast', icon: Radio },
              { id: 'metrics', label: 'Overview', icon: BarChart3 },
            ].map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold whitespace-nowrap transition ${
                    isActive
                      ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold shadow'
                      : 'text-slate-300 hover:bg-white/5 hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </nav>

          <div className="bg-[#09110d]/90 border border-white/10 rounded-2xl p-5 sm:p-6 shadow-2xl">
            {/* 1. CARD STUDIO */}
            {activeTab === 'cards' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/10">
                  <div>
                    <h3 className="text-base font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                      <Layers className="w-4 h-4 text-casino-gold" />
                      Playing Card Craftsmanship
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Mix any deck face with any guilloché card back, plus index legibility and cardstock finish.
                    </p>
                  </div>
                </div>

                {/* Craftsmanship Controls */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-black/45 border border-white/10 rounded-2xl p-4">
                  {/* Corner Index Scale */}
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1.5">
                      Corner Index Size
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'normal', label: 'Standard', sub: 'Classic proportions' },
                        { id: 'large', label: 'Jumbo Index', sub: 'High-legibility' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCornerRankSize(opt.id as 'normal' | 'large')}
                          className={`px-3 py-2 rounded-xl border text-left transition ${
                            cornerRankSize === opt.id
                              ? 'border-casino-gold bg-amber-500/15 text-white'
                              : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Suit Palette Mode */}
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1.5">
                      Suit Color Contrast
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { val: false, label: 'Classic 2-Color', sub: 'Red & Obsidian' },
                        { val: true, label: '4-Color Pro', sub: '♦ Blue · ♣ Green' },
                      ].map((opt) => (
                        <button
                          key={String(opt.val)}
                          type="button"
                          onClick={() => setFourColorSuits(opt.val)}
                          className={`px-3 py-2 rounded-xl border text-left transition ${
                            fourColorSuits === opt.val
                              ? 'border-casino-gold bg-amber-500/15 text-white'
                              : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Court Art Style */}
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1.5">
                      Court Card Artwork (J / Q / K)
                    </label>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { id: 'vintage-illustrated', label: 'Heraldic Engraved', sub: 'Double-headed royal' },
                        { id: 'minimal-vector', label: 'Minimal Emblem', sub: 'Architectural clean' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            setCourtArtStyle(opt.id as 'vintage-illustrated' | 'minimal-vector')
                          }
                          className={`px-3 py-2 rounded-xl border text-left transition ${
                            courtArtStyle === opt.id
                              ? 'border-casino-gold bg-amber-500/15 text-white'
                              : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Cardstock Finish */}
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1.5">
                      Cardstock Texture & Edge
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'linen', label: 'Linen' },
                        { id: 'foil-edge', label: 'Gilt Foil' },
                        { id: 'matte', label: 'Matte' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setCardFinish(opt.id as CardFinishStyle)}
                          className={`px-2 py-2.5 rounded-xl border text-center text-xs font-bold transition ${
                            cardFinish === opt.id
                              ? 'border-casino-gold bg-amber-500/15 text-white'
                              : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Independent Card Back Selector */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs uppercase tracking-wider font-semibold text-casino-gold">
                      Card Back Pattern (Mix & Match)
                    </label>
                    <span className="text-[11px] text-slate-400">
                      Pairs with any front deck
                    </span>
                  </div>
                  <div className="grid grid-cols-4 sm:grid-cols-8 gap-2">
                    {CARD_BACK_OPTIONS.map((bk) => {
                      const active = backStyle === bk.id;
                      return (
                        <button
                          key={bk.id}
                          type="button"
                          onClick={() => setBackStyle(bk.id)}
                          className={`p-2 rounded-xl border flex flex-col items-center gap-1.5 transition ${
                            active
                              ? 'border-casino-gold bg-amber-500/15 shadow-gold'
                              : 'border-white/10 bg-black/40 hover:border-white/30'
                          }`}
                          title={`${bk.name} — ${bk.subtitle}`}
                        >
                          <CardView
                            isFaceDown
                            size="xs"
                            overrideBackStyle={bk.id}
                            className="pointer-events-none !w-9 !h-[50px]"
                          />
                          <span className="text-[10px] font-semibold text-slate-200 truncate w-full text-center">
                            {bk.name.split(' ')[0]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 8 Front Deck Styles */}
                <div>
                  <label className="block text-xs uppercase tracking-wider font-semibold text-casino-gold mb-2.5">
                    Deck Face Edition
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    {DECK_CATALOG.map((deck) => {
                      const isSelected = deckStyle === deck.id;
                      return (
                        <div
                          key={deck.id}
                          onClick={() => {
                            setDeckStyle(deck.id);
                            setBackStyle(deck.backId);
                          }}
                          className={`cursor-pointer rounded-2xl p-3.5 border transition-all flex flex-col justify-between ${
                            isSelected
                              ? 'border-casino-gold bg-amber-500/10 shadow-gold'
                              : 'border-white/10 bg-black/40 hover:border-white/25'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between mb-1">
                              <div>
                                <h4 className="text-sm font-bold text-white">{deck.title}</h4>
                                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300/90">
                                  {deck.tag}
                                </span>
                              </div>
                              {isSelected && <Check className="w-4 h-4 text-casino-gold shrink-0" />}
                            </div>

                            <div className="flex items-center justify-center -space-x-2 p-2.5 rounded-xl bg-black/60 border border-white/10 my-2.5 overflow-hidden">
                              {deck.sampleCards.map((c, cIdx) => (
                                <div key={c.id} style={{ transform: `rotate(${(cIdx - 1) * 4}deg)` }}>
                                  <CardView
                                    card={c}
                                    size="md"
                                    overrideDeckStyle={deck.id}
                                    overrideCornerRankSize={cornerRankSize}
                                    overrideCourtArtStyle={courtArtStyle}
                                    overrideCardFinish={cardFinish}
                                    overrideFourColorSuits={fourColorSuits}
                                    overrideCustomOverrides={customCardOverrides}
                                    className="pointer-events-none !w-[52px] !h-[72px] shadow-xl"
                                  />
                                </div>
                              ))}
                              <div style={{ transform: 'rotate(7deg)' }}>
                                <CardView
                                  size="md"
                                  isFaceDown
                                  overrideBackStyle={deck.backId}
                                  className="pointer-events-none !w-[52px] !h-[72px] shadow-xl"
                                />
                              </div>
                            </div>

                            <p className="text-[11px] text-slate-400 leading-snug mb-2.5">{deck.desc}</p>
                          </div>

                          <div className="grid grid-cols-2 gap-2 mt-3">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeckStyle(deck.id);
                                setBackStyle(deck.backId);
                              }}
                              className={`py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition ${
                                isSelected
                                  ? 'bg-casino-gold text-slate-950'
                                  : 'bg-white/10 hover:bg-white/15 text-slate-300'
                              }`}
                            >
                              {isSelected ? 'Active Deck' : 'Apply Deck'}
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setDeckStyle(deck.id);
                                setBackStyle(deck.backId);
                                setActiveEditingDeckId(deck.id);
                                const cardKey = `${deck.id}-SPADES-A`;
                                const existing = customCardOverrides[cardKey] || {};
                                setEditingCardKey(cardKey);
                                setEditCardRankInput('A');
                                setEditCardSuitSymbol('SPADES');
                                setEditCardStyleVariant(existing.styleVariant || 'classic');
                                setEditShowBorder(existing.showBorder ?? true);
                                setEditBorderStyle(existing.borderStyle || 'double');
                                setEditCardTintInput(existing.tint || '');
                                setEditCardFaceColor(existing.cardFaceColor || '');
                                setEditCardScale(existing.scale ?? 1.0);
                                setEditCardOffsetX(existing.offsetX ?? 0);
                                setEditCardOffsetY(existing.offsetY ?? 0);
                                setEditModalTab('style');
                                setEditShowGrid(true);
                              }}
                              className="py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider bg-amber-500/20 hover:bg-amber-500/30 border border-casino-gold/50 text-amber-200 transition flex items-center justify-center gap-1"
                            >
                              <Edit3 className="w-3 h-3" />
                              <span>Customize</span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Deck Cards Inspector (Directly in Card Studio after Deck Face Edition) */}
                <div className="pt-6 border-t border-white/10 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                        <Edit3 className="w-4 h-4 text-casino-gold" />
                        Card Customizer: {DECK_CATALOG.find((d) => d.id === deckStyle)?.title || deckStyle}
                      </h4>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Inspect all 13 cards for any suit. Click 'Edit' on any card (e.g. Ace of Spades) to customize spade styles, crown, borders, and position.
                      </p>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSaveAllGlobally}
                        disabled={isSavingAll}
                        className="px-3 py-1.5 bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider shadow hover:brightness-110 transition"
                      >
                        Publish Cards
                      </button>
                    </div>
                  </div>

                  {/* Suit Selector Bar */}
                  <div className="grid grid-cols-4 gap-2">
                    {ALL_SUITS.map((s) => {
                      const active = editCardSuitSymbol === s;
                      return (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setEditCardSuitSymbol(s)}
                          className={`flex items-center justify-center gap-2 py-2 rounded-xl border text-xs font-bold transition ${
                            active
                              ? 'border-casino-gold bg-amber-500/15 text-white shadow'
                              : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="w-4 h-4">
                            <OrnateSuitSvg suit={s} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
                          </div>
                          <span className="capitalize">{s.toLowerCase()}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* 13 Cards Grid (A, 2..10, J, Q, K) for the active deck & suit */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-5 gap-3">
                    {FULL_RANKS.map((rk) => {
                      const cardKey = `${deckStyle}-${editCardSuitSymbol}-${rk}`;
                      const customOverride = customCardOverrides[cardKey] || {};
                      const effectiveRank = customOverride.rank || rk;
                      const sampleCard: Card = {
                        id: cardKey,
                        suit: editCardSuitSymbol as any,
                        rank: effectiveRank as any,
                        value: rk === 'A' ? 14 : rk === 'K' ? 13 : rk === 'Q' ? 12 : rk === 'J' ? 11 : parseInt(rk) || 2,
                      };

                      return (
                        <div
                          key={cardKey}
                          className="bg-black/50 border border-white/10 rounded-2xl p-3 flex flex-col items-center justify-between gap-3 shadow-lg hover:border-white/20 transition"
                        >
                          <div className="scale-90">
                            <CardView
                              card={sampleCard}
                              size="md"
                              overrideDeckStyle={deckStyle}
                              overrideBackStyle={backStyle}
                              overrideCornerRankSize={cornerRankSize}
                              overrideCourtArtStyle={courtArtStyle}
                              overrideCardFinish={cardFinish}
                              overrideFourColorSuits={fourColorSuits}
                              overrideCustomOverrides={customCardOverrides}
                            />
                          </div>

                          <div className="w-full flex items-center justify-between pt-2 border-t border-white/10">
                            <span className="text-[10px] font-mono text-slate-300 font-bold">
                              {editCardSuitSymbol[0]}-{rk}
                            </span>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCardKey(cardKey);
                                setActiveEditingDeckId(deckStyle);
                                setEditCardRankInput(effectiveRank);
                                setEditCardSuitSymbol(editCardSuitSymbol);
                                setEditCardStyleVariant(customOverride.styleVariant || 'classic');
                                setEditShowBorder(customOverride.showBorder ?? true);
                                setEditBorderStyle(customOverride.borderStyle || 'double');
                                setEditCardTintInput(customOverride.tint || '');
                                setEditCardFaceColor(customOverride.cardFaceColor || '');
                                setEditCardScale(customOverride.scale ?? 1.0);
                                setEditCardOffsetX(customOverride.offsetX ?? 0);
                                setEditCardOffsetY(customOverride.offsetY ?? 0);
                                setEditModalTab('style');
                                setEditShowGrid(true);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-casino-gold/20 hover:bg-casino-gold/30 border border-casino-gold/50 text-amber-200 text-[10px] font-semibold transition"
                            >
                              Edit
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* 4. TABLE & FELT */}
            {activeTab === 'themes' && (
              <div className="space-y-6">
                <div className="pb-3 border-b border-white/10">
                  <h3 className="text-base font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                    <Palette className="w-4 h-4 text-casino-gold" />
                    Table Cloth, Rail & Silkscreen Markings
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Configure house default table felt, inner rail linework, and custom parlor branding.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-black/45 border border-white/10 rounded-2xl p-4">
                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1.5">
                      Silkscreen Parlor Title
                    </label>
                    <input
                      type="text"
                      maxLength={36}
                      value={parlorLabel}
                      onChange={(e) => setParlorLabel(e.target.value)}
                      placeholder="BHABHI THOLA · GRAND PARLOR"
                      className="w-full bg-black/60 border border-white/15 focus:border-casino-gold rounded-xl px-3 py-2 text-xs text-white focus:outline-none font-display tracking-wider uppercase"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {[
                        'BHABHI THOLA · GRAND PARLOR',
                        'ROYAL PALACE CLUB',
                        'LAHORE HIGH STAKES',
                      ].map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setParlorLabel(preset)}
                          className="text-[10px] px-2 py-0.5 rounded bg-white/5 hover:bg-amber-500/15 border border-white/10 text-slate-300 hover:text-amber-200 transition"
                        >
                          {preset.split(' · ')[0]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] uppercase tracking-wider font-semibold text-amber-300 mb-1.5">
                      Felt Linework Style
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[
                        { id: 'classic', label: 'Classic', sub: 'Ring + Dashed' },
                        { id: 'ornate', label: 'Ornate', sub: 'Double + Suits' },
                        { id: 'clean', label: 'Minimal', sub: 'Pure Baize' },
                      ].map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setFeltMarkingStyle(opt.id as FeltMarkingStyle)}
                          className={`p-2 rounded-xl border text-left transition ${
                            feltMarkingStyle === opt.id
                              ? 'border-casino-gold bg-amber-500/15 text-white'
                              : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                          }`}
                        >
                          <div className="text-xs font-bold">{opt.label}</div>
                          <div className="text-[10px] text-slate-400">{opt.sub}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  {(Object.keys(CASINO_THEMES) as ThemeId[]).map((tId) => {
                    const item = CASINO_THEMES[tId];
                    const isSelected = selectedTheme === tId;
                    return (
                      <div
                        key={tId}
                        onClick={() => setSelectedTheme(tId)}
                        className={`cursor-pointer rounded-2xl p-3.5 border transition-all flex flex-col justify-between ${
                          isSelected
                            ? 'border-casino-gold bg-amber-500/10 shadow-gold'
                            : 'border-white/10 bg-black/40 hover:border-white/25'
                        }`}
                      >
                        <div>
                          <div
                            className="w-full h-16 rounded-[45px] p-1.5 flex items-center justify-center mb-2.5 border overflow-hidden relative"
                            style={{
                              background: item.railStyle,
                              borderColor: item.railBorder,
                              boxShadow: 'inset 0 1px 4px rgba(255,255,255,0.2), inset 0 -4px 8px rgba(0,0,0,0.8)',
                            }}
                          >
                            <div
                              className="w-full h-full rounded-[40px] p-[2px] flex items-center justify-center"
                              style={{ background: item.goldTrim }}
                            >
                              <div
                                className="w-full h-full rounded-[38px] flex items-center justify-center border border-black/50 relative overflow-hidden"
                                style={{ background: item.feltStyle }}
                              >
                                <div
                                  className="absolute inset-0 opacity-[0.06] pointer-events-none"
                                  style={{
                                    backgroundImage:
                                      'repeating-linear-gradient(45deg, #fff 0, #fff 1px, transparent 1px, transparent 3px), repeating-linear-gradient(-45deg, #000 0, #000 1px, transparent 1px, transparent 3px)',
                                  }}
                                />
                                <span className="text-[9px] font-display font-bold tracking-widest uppercase text-white/90 relative z-10">
                                  {item.badge}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-between mb-1">
                            <h4 className="text-xs font-bold text-white truncate">{item.name}</h4>
                            {isSelected && <Check className="w-4 h-4 text-casino-gold" />}
                          </div>
                          <p className="text-[11px] text-slate-400 line-clamp-2 mb-3">{item.tagline}</p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedTheme(tId);
                          }}
                          className={`w-full py-1.5 rounded-xl text-[11px] font-bold uppercase tracking-wider transition ${
                            isSelected ? 'bg-emerald-600 text-white' : 'bg-white/10 hover:bg-white/15 text-slate-300'
                          }`}
                        >
                          {isSelected ? 'Active Cloth' : 'Select Cloth'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. MOTION & AUDIO */}
            {activeTab === 'animations' && (
              <div className="space-y-5">
                <div className="pb-3 border-b border-white/10">
                  <h3 className="text-base font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-casino-gold" />
                    Table Motion, Landing Physics & Audio
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Fine-tune how cards fly, land on the pot, and sound across every table.
                  </p>
                </div>

                <div>
                  <label className="block text-xs uppercase font-semibold text-casino-gold mb-2">
                    Dealing Velocity
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'smooth-ribbon', label: 'Smooth Ribbon', sub: 'Flowing 0.75s arc' },
                      { id: 'casino-pitch', label: 'Casino Pitch', sub: 'Brisk 0.6s pitch' },
                      { id: 'tactile-snap', label: 'Tactile Snap', sub: 'Fast 0.45s rapid deal' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnimState({ ...animState, dealStyle: opt.id as any })}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          animState.dealStyle === opt.id
                            ? 'border-casino-gold bg-amber-500/15 text-white font-bold'
                            : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>{opt.label}</div>
                        <p className="text-[11px] font-normal text-slate-400 mt-0.5">{opt.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase font-semibold text-casino-gold mb-2">
                    Card Landing Physics
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'perspective-tilt', label: 'Perspective Tilt', sub: '3D angled drop into pot' },
                      { id: 'spring-bounce', label: 'Spring Bounce', sub: 'Playful felt cushion settle' },
                      { id: 'flat-snap', label: 'Flat Snap', sub: 'Instant pro tournament snap' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnimState({ ...animState, cardLanding: opt.id as any })}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          animState.cardLanding === opt.id
                            ? 'border-casino-gold bg-amber-500/15 text-white font-bold'
                            : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>{opt.label}</div>
                        <p className="text-[11px] font-normal text-slate-400 mt-0.5">{opt.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs uppercase font-semibold text-casino-gold mb-2">
                    Overhead Table Spotlight
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'vibrant', label: 'Balanced Halo', sub: 'Warm parlor depth' },
                      { id: 'subtle', label: 'Muted Felt', sub: 'Low glare soft focus' },
                      { id: 'cinematic', label: 'Studio Focus', sub: 'Dramatic spotlight + rim glow' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setAnimState({ ...animState, ambientGlow: opt.id as any })}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          animState.ambientGlow === opt.id
                            ? 'border-casino-gold bg-amber-500/15 text-white font-bold'
                            : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>{opt.label}</div>
                        <p className="text-[11px] font-normal text-slate-400 mt-0.5">{opt.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs uppercase font-semibold text-casino-gold">
                      House Sound Profile
                    </label>
                    <button
                      type="button"
                      onClick={() => playSoundTest('deal')}
                      className="text-[11px] font-semibold text-amber-300 hover:text-amber-200 inline-flex items-center gap-1"
                    >
                      <Volume2 className="w-3.5 h-3.5" /> Test Deal Riffle
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'classic-vegas', label: 'Card Snap FX', sub: 'Crisp wooden snaps & cues' },
                      { id: 'minimal-bell', label: 'Minimal Chime', sub: 'Soft acoustic sine chimes' },
                      { id: 'muted', label: 'Muted', sub: 'Silent lounge default' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          const nextPack = opt.id as AnimationSettings['soundPack'];
                          setAnimState({ ...animState, soundPack: nextPack });
                          if (nextPack !== 'muted') playSoundTest('card', nextPack);
                        }}
                        className={`p-3 rounded-xl border text-left text-xs transition ${
                          animState.soundPack === opt.id
                            ? 'border-casino-gold bg-amber-500/15 text-white font-bold'
                            : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                        }`}
                      >
                        <div>{opt.label}</div>
                        <p className="text-[11px] font-normal text-slate-400 mt-0.5">{opt.sub}</p>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 6. LANGUAGE */}
            {activeTab === 'language' && (
              <div>
                <div className="mb-4 pb-3 border-b border-white/10">
                  <h3 className="text-base font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                    <Globe className="w-4 h-4 text-casino-gold" />
                    Default Interface Language
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Sets the default language for table prompts, rules, and lobby actions.
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {(Object.keys(LANGUAGE_LABELS) as SiteLanguage[]).map((langKey) => {
                    const item = LANGUAGE_LABELS[langKey];
                    const isSelected = siteLang === langKey;
                    const sampleT = TRANSLATIONS[langKey];
                    return (
                      <div
                        key={langKey}
                        onClick={() => setSiteLang(langKey)}
                        className={`cursor-pointer rounded-xl p-4 border text-center transition-all ${
                          isSelected
                            ? 'border-casino-gold bg-amber-500/15 shadow-gold'
                            : 'border-white/10 bg-black/40 hover:border-white/25'
                        }`}
                      >
                        <h4 className="text-xs font-bold text-white">{item.name}</h4>
                        <p className="text-base font-display text-amber-300 font-semibold mt-1">{item.nativeName}</p>
                        <p className="text-[10px] text-slate-400 mt-1 truncate">
                          {sampleT.dealCards} · {sampleT.sortHand}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 7. BROADCAST BANNER */}
            {activeTab === 'events' && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-white/10">
                  <h3 className="text-base font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                    <Radio className="w-4 h-4 text-casino-gold" />
                    Lounge Broadcast Banner
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Configure the announcement ribbon displayed across Lobby and active tables.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-casino-gold mb-1">Headline</label>
                    <input
                      type="text"
                      value={eventTitle}
                      onChange={(e) => setEventTitle(e.target.value)}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-casino-gold"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-casino-gold mb-1">Badge Tag</label>
                    <input
                      type="text"
                      value={eventTag}
                      onChange={(e) => setEventTag(e.target.value)}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-casino-gold uppercase font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-casino-gold mb-1">Description</label>
                  <input
                    type="text"
                    value={eventDesc}
                    onChange={(e) => setEventDesc(e.target.value)}
                    className="w-full bg-black/50 border border-white/15 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-casino-gold"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-casino-gold mb-1.5">
                    Banner Glow Accent
                  </label>
                  <div className="grid grid-cols-5 gap-2">
                    {(
                      [
                        { id: 'gold', label: 'Gold', swatch: 'bg-amber-400' },
                        { id: 'emerald', label: 'Emerald', swatch: 'bg-emerald-400' },
                        { id: 'rose', label: 'Ruby', swatch: 'bg-rose-400' },
                        { id: 'cyan', label: 'Cyan', swatch: 'bg-cyan-400' },
                        { id: 'purple', label: 'Violet', swatch: 'bg-purple-400' },
                      ] as { id: SiteEvent['glowColor']; label: string; swatch: string }[]
                    ).map((g) => (
                      <button
                        key={g.id}
                        type="button"
                        onClick={() => setEventGlow(g.id)}
                        className={`py-2 px-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition ${
                          eventGlow === g.id
                            ? 'border-casino-gold bg-white/10 text-white'
                            : 'border-white/10 bg-black/40 text-slate-400 hover:border-white/25'
                        }`}
                      >
                        <span className={`w-2.5 h-2.5 rounded-full ${g.swatch}`} />
                        <span>{g.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-white/10">
                  <span className="text-xs text-slate-400">Banner Visibility</span>
                  <button
                    type="button"
                    onClick={() => setEventActive((prev) => !prev)}
                    className={`px-4 py-1.5 rounded-xl text-xs font-bold transition ${
                      eventActive ? 'bg-emerald-500 text-slate-950' : 'bg-white/10 text-slate-400'
                    }`}
                  >
                    {eventActive ? 'Broadcast Active' : 'Broadcast Hidden'}
                  </button>
                </div>
              </div>
            )}

            {/* 8. OVERVIEW / METRICS */}
            {activeTab === 'metrics' && (
              <div className="space-y-4">
                <div className="pb-3 border-b border-white/10 flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-display font-bold text-gold-gradient tracking-wide flex items-center gap-2">
                      <BarChart3 className="w-4 h-4 text-casino-gold" />
                      Lounge Overview
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Live account and table totals visible only to signed-in directors.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => loadAdminBootstrap()}
                    className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5"
                  >
                    <RefreshCw className="w-3.5 h-3.5" /> Refresh
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="bg-black/45 border border-white/10 rounded-2xl p-4 text-center">
                    <Users className="w-5 h-5 text-amber-400 mx-auto mb-1.5" />
                    <div className="text-2xl font-bold text-white font-mono tabular-nums">
                      {dbStats.totalUsers}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-1">Accounts</div>
                  </div>
                  <div className="bg-black/45 border border-white/10 rounded-2xl p-4 text-center">
                    <Layers className="w-5 h-5 text-emerald-400 mx-auto mb-1.5" />
                    <div className="text-2xl font-bold text-white font-mono tabular-nums">
                      {dbStats.totalRooms}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-1">Rooms Created</div>
                  </div>
                  <div className="bg-black/45 border border-white/10 rounded-2xl p-4 text-center">
                    <Trophy className="w-5 h-5 text-yellow-400 mx-auto mb-1.5" />
                    <div className="text-2xl font-bold text-white font-mono tabular-nums">
                      {dbStats.totalGamesPlayed}
                    </div>
                    <div className="text-[10px] text-slate-400 uppercase tracking-wider mt-1">Rounds Finished</div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: LIVE SIMULATION STAGE */}
        <div className="lg:col-span-5 flex flex-col lg:sticky lg:top-6">
          <div className="bg-[#09110d]/95 border border-casino-gold/40 rounded-2xl p-4 sm:p-5 shadow-2xl backdrop-blur-md">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-white/10">
              <div className="flex items-center gap-2">
                <Eye className="w-4 h-4 text-casino-gold" />
                <h3 className="text-xs font-bold text-gold-gradient uppercase tracking-wider">
                  Live Preview Studio
                </h3>
              </div>

              <div className="flex items-center gap-1 bg-black/60 border border-white/10 rounded-lg p-0.5 text-[10px]">
                <button
                  type="button"
                  onClick={() => setPreviewStageMode('table')}
                  className={`px-2 py-1 rounded font-semibold transition ${
                    previewStageMode === 'table' ? 'bg-casino-gold text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Table View
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewStageMode('hand')}
                  className={`px-2 py-1 rounded font-semibold transition ${
                    previewStageMode === 'hand' ? 'bg-casino-gold text-slate-950' : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Hand Fan
                </button>
              </div>
            </div>

            {/* Stage Test Controls */}
            <div className="flex items-center justify-between gap-1.5 mb-3">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setPreviewFlipped((prev) => !prev)}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-[10px] font-semibold flex items-center gap-1"
                >
                  <RotateCw className="w-3 h-3 text-casino-gold" />
                  <span>{previewFlipped ? 'Show Face' : 'Show Back'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPreviewDealing(true);
                    playSoundTest('deal');
                    setTimeout(() => setPreviewDealing(false), 750);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-slate-200 text-[10px] font-semibold flex items-center gap-1"
                >
                  <Play className="w-3 h-3 text-emerald-400" />
                  <span>Deal</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playSoundTest('thola');
                    setPreviewThola(true);
                    setTimeout(() => setPreviewThola(false), 1800);
                  }}
                  className="px-2.5 py-1 rounded-lg bg-red-950/70 hover:bg-red-900/80 border border-red-500/45 text-red-200 text-[10px] font-semibold flex items-center gap-1"
                >
                  <Flame className="w-3 h-3 text-red-400" />
                  <span>Thola</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => playSoundTest('card')}
                className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 border border-white/15 text-amber-300 text-[10px] font-semibold flex items-center gap-1"
              >
                <Volume2 className="w-3 h-3" />
                <span>Audio</span>
              </button>
            </div>

            <div
              className={`w-full rounded-2xl p-3 relative overflow-hidden transition-all duration-500 border border-white/10 bg-gradient-to-b ${currentPreviewTheme.bgGradient}`}
            >
              {eventActive && (
                <div className={`w-full mb-2 ${currentEventStyle.wrap} border rounded-lg px-2.5 py-1 flex items-center gap-1.5 text-[11px]`}>
                  <Sparkles className={`w-3 h-3 shrink-0 ${currentEventStyle.accent}`} />
                  <span className={`font-mono text-[8px] uppercase font-bold px-1 rounded ${currentEventStyle.badge}`}>
                    {eventTag || 'EVENT'}
                  </span>
                  <span className="font-semibold truncate">{eventTitle}</span>
                </div>
              )}

              {previewThola && (
                <div className="absolute top-10 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-red-900 to-amber-900 border border-amber-300 text-white font-display px-4 py-1.5 rounded-xl shadow-gold flex items-center gap-2">
                  <Flame className="w-4 h-4 text-amber-300" />
                  <span className="font-bold text-[11px] uppercase tracking-wider">{currentPreviewT.tholaHit}</span>
                </div>
              )}

              {previewStageMode === 'table' ? (
                <div className="relative w-full h-[225px] sm:h-[250px] mx-auto flex items-center justify-center my-2">
                  <div
                    className="w-full h-full rounded-[150px] p-2.5 relative flex items-center justify-center transition-all duration-500 border-2"
                    style={{
                      background: currentPreviewTheme.railStyle,
                      borderColor: currentPreviewTheme.railBorder,
                      boxShadow:
                        animState.ambientGlow === 'cinematic'
                          ? `inset 0 2px 5px rgba(255,255,255,0.22), inset 0 -6px 12px rgba(0,0,0,0.85), ${currentPreviewTheme.glowShadow}`
                          : 'inset 0 2px 5px rgba(255,255,255,0.2), inset 0 -6px 12px rgba(0,0,0,0.85), 0 18px 40px rgba(0,0,0,0.85)',
                    }}
                  >
                    <div className="absolute inset-1 rounded-[145px] border border-white/10 pointer-events-none" />
                    <div
                      className="w-full h-full rounded-[140px] p-[4px] shadow-[inset_0_2px_6px_rgba(0,0,0,0.65)] flex items-center justify-center"
                      style={{ background: currentPreviewTheme.goldTrim }}
                    >
                      <div
                        className="w-full h-full rounded-[134px] relative flex items-center justify-center overflow-hidden border border-black/60 shadow-[inset_0_0_45px_rgba(0,0,0,0.8)]"
                        style={{ background: currentPreviewTheme.feltStyle }}
                      >
                        <div
                          className="absolute inset-0 pointer-events-none"
                          style={{
                            background:
                              animState.ambientGlow === 'cinematic'
                                ? 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.14) 0%, transparent 60%, rgba(0,0,0,0.42) 100%)'
                                : animState.ambientGlow === 'subtle'
                                ? 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.03) 0%, transparent 60%, rgba(0,0,0,0.28) 100%)'
                                : 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.08) 0%, transparent 60%, rgba(0,0,0,0.35) 100%)',
                          }}
                        />
                        <div
                          className="absolute inset-0 pointer-events-none opacity-[0.06]"
                          style={{
                            backgroundImage:
                              'repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 3px), repeating-linear-gradient(-45deg, #000000 0, #000000 1px, transparent 1px, transparent 3px)',
                          }}
                        />

                        {feltMarkingStyle !== 'clean' && (
                          <>
                            <div
                              className="absolute inset-3 rounded-[118px] border pointer-events-none"
                              style={{ borderColor: `${currentPreviewTheme.accentColor}48` }}
                            />
                            <div
                              className={`absolute inset-4 rounded-[110px] border pointer-events-none ${
                                feltMarkingStyle === 'ornate' ? 'border-double opacity-75' : 'border-dashed opacity-45'
                              }`}
                              style={{ borderColor: `${currentPreviewTheme.accentColor}50` }}
                            />
                          </>
                        )}

                        {feltMarkingStyle !== 'clean' && (
                          <div className="absolute top-[10%] left-1/2 -translate-x-1/2 pointer-events-none opacity-40 select-none">
                            <span
                              className="text-[7px] font-display uppercase tracking-[0.28em] font-bold whitespace-nowrap"
                              style={{ color: currentPreviewTheme.accentColor }}
                            >
                              {parlorLabel || 'BHABHI THOLA · GRAND PARLOR'}
                            </span>
                          </div>
                        )}

                        <div className="relative flex items-center justify-center gap-4 z-10">
                          <div
                            className={`flex items-center justify-center -space-x-2.5 transition-transform duration-300 ${
                              previewDealing ? 'scale-110 -translate-y-2' : ''
                            }`}
                          >
                            {DUMMY_PREVIEW_TRICK.map((card, idx) => (
                              <div
                                key={`${card.id}-${animState.cardLanding}-${previewDealing}`}
                                style={{
                                  transform: `rotate(${(idx - 1.5) * 6}deg)`,
                                  zIndex: idx + 1,
                                }}
                              >
                                <div className={landingPreviewClass}>
                                  <CardView
                                    card={card}
                                    size="sm"
                                    isFaceDown={previewFlipped}
                                    overrideDeckStyle={deckStyle}
                                    overrideBackStyle={backStyle}
                                    overrideCornerRankSize={cornerRankSize}
                                    overrideCourtArtStyle={courtArtStyle}
                                    overrideCardFinish={cardFinish}
                                    overrideFourColorSuits={fourColorSuits}
                                    overrideCustomOverrides={customCardOverrides}
                                    className="shadow-lg"
                                  />
                                </div>
                              </div>
                            ))}
                          </div>

                          <div className="flex flex-col items-center">
                            <div className="relative w-7 h-10">
                              <div className="absolute -top-0.5 -left-0.5 opacity-80">
                                <CardView isFaceDown size="xs" overrideBackStyle={backStyle} />
                              </div>
                              <div className="relative">
                                <CardView isFaceDown size="xs" overrideBackStyle={backStyle} />
                              </div>
                            </div>
                            <span className="mt-1 text-[9px] font-mono tabular-nums font-bold text-amber-200 bg-black/75 border border-casino-gold/40 px-1.5 py-0.2 rounded">
                              18
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="absolute top-[-12px] left-1/2 -translate-x-1/2 flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/85 border border-casino-gold/45 text-[9px] text-amber-200 font-semibold z-20">
                      <img src="/avatars/male_m1.jpg" alt="Ahmed" className="w-3.5 h-3.5 rounded-full object-cover" />
                      <span>Ahmed (15)</span>
                    </div>
                    <div className="absolute top-1/2 -translate-y-1/2 left-[-6px] flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/85 border border-emerald-500/45 text-[9px] text-emerald-300 font-semibold z-20">
                      <img src="/avatars/female_f2.jpg" alt="Zara" className="w-3.5 h-3.5 rounded-full object-cover" />
                      <span>Zara · SAFE</span>
                    </div>
                    <div className="absolute top-1/2 -translate-y-1/2 right-[-6px] flex items-center gap-1 px-2 py-0.5 rounded-full bg-black/85 border border-white/15 text-[9px] text-slate-300 font-semibold z-20">
                      <img src="/avatars/male_m3.jpg" alt="Bot" className="w-3.5 h-3.5 rounded-full object-cover" />
                      <span>Bot (8)</span>
                    </div>
                    <div className="absolute bottom-[-12px] left-[15%] flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-500/25 border border-amber-400 text-[10px] text-amber-100 font-bold z-20">
                      <img src="/avatars/male_m2.jpg" alt="You" className="w-3.5 h-3.5 rounded-full object-cover" />
                      <span>{currentPreviewT.yourTurn}</span>
                    </div>
                  </div>
                </div>
              ) : (
                /* Full Close-Up Player Hand Fan Preview */
                <div
                  className="w-full h-[225px] sm:h-[250px] rounded-xl border border-white/10 flex flex-col items-center justify-center relative overflow-hidden my-2"
                  style={{ background: currentPreviewTheme.feltStyle }}
                >
                  <div className="text-[10px] font-mono uppercase tracking-widest text-amber-200/80 mb-4">
                    Close-Up Player Hand ({cornerRankSize === 'large' ? 'Jumbo Index' : 'Standard'} · {fourColorSuits ? '4-Color' : '2-Color'} · {cardFinish})
                  </div>
                  <div className="flex items-end justify-center px-2">
                    {DUMMY_HAND_FAN.map((card, idx) => {
                      const mid = (DUMMY_HAND_FAN.length - 1) / 2;
                      const offset = idx - mid;
                      const angle = offset * 4.5;
                      const yDrop = Math.pow(offset / mid, 2) * 10;
                      return (
                        <div
                          key={card.id}
                          style={{
                            marginLeft: idx === 0 ? 0 : -18,
                            transform: `translateY(${yDrop}px) rotate(${angle}deg)`,
                            transformOrigin: 'bottom center',
                            zIndex: idx + 1,
                          }}
                        >
                          <CardView
                            card={card}
                            size="md"
                            isFaceDown={previewFlipped}
                            isPlayable={idx === 0 || idx === 2}
                            overrideDeckStyle={deckStyle}
                            overrideBackStyle={backStyle}
                            overrideCornerRankSize={cornerRankSize}
                            overrideCourtArtStyle={courtArtStyle}
                            overrideCardFinish={cardFinish}
                            overrideFourColorSuits={fourColorSuits}
                            overrideCustomOverrides={customCardOverrides}
                            className="shadow-2xl !w-[68px] !h-[96px]"
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-2.5 border-t border-white/10 text-[10px]">
                <div className="flex items-center gap-1.5 truncate text-slate-300">
                  <span className="font-bold text-amber-300">{LANGUAGE_LABELS[siteLang]?.name}</span>
                  <span className="text-slate-600">·</span>
                  <span className="text-emerald-300 font-medium truncate">{currentPreviewTheme.name}</span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <span className="px-2 py-0.5 rounded bg-casino-gold text-slate-950 font-bold">
                    {currentPreviewT.dealCards}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300">
                    {currentPreviewT.sortHand}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleSaveAllGlobally}
              disabled={isSavingAll}
              className="mt-3.5 w-full py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-bold text-xs uppercase tracking-wider shadow-gold flex items-center justify-center gap-2 transition disabled:opacity-50"
            >
              {isSavingAll ? (
                <>
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Publishing...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5" />
                  <span>Publish House Settings</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* PROFESSIONAL CARD INSPECTOR MODAL */}
      {editingCardKey && (
        <div
          className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6"
          onClick={() => setEditingCardKey(null)}
        >
          <div
            className="bg-[#0b130f] border border-casino-gold/50 rounded-3xl max-w-4xl w-full p-6 sm:p-8 shadow-2xl space-y-6 overflow-hidden relative"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-white/10 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 to-amber-300 flex items-center justify-center shadow-gold">
                  <Edit3 className="w-5 h-5 text-slate-950" />
                </div>
                <div>
                  <h3 className="font-display font-bold text-base text-gold-gradient tracking-wide uppercase">
                    Card Inspector & Customizer: {editingCardKey}
                  </h3>
                  <p className="text-xs text-slate-400 mt-0.5">
                    Customize card emblem style variants, border framing, scale, position, and tint palette.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setEditingCardKey(null)}
                className="text-slate-400 hover:text-white p-2 rounded-xl bg-white/5 hover:bg-white/10 transition"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Top Rank & Suit Quick Switcher Bar */}
            <div className="flex flex-wrap items-center gap-2 bg-black/40 border border-white/10 p-2.5 rounded-2xl">
              <span className="text-[10px] font-mono uppercase tracking-wider text-amber-300 font-bold mr-1">
                Select Card:
              </span>
              <div className="flex items-center gap-1">
                {ALL_SUITS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => {
                      setEditCardSuitSymbol(s);
                      const newKey = `${activeEditingDeckId}-${s}-${editCardRankInput || 'A'}`;
                      setEditingCardKey(newKey);
                      const existing = customCardOverrides[newKey] || {};
                      setEditCardStyleVariant(existing.styleVariant || 'classic');
                      setEditShowBorder(existing.showBorder ?? true);
                      setEditBorderStyle(existing.borderStyle || 'double');
                      setEditCardTintInput(existing.tint || '');
                      setEditCardFaceColor(existing.cardFaceColor || '');
                      setEditCardScale(existing.scale ?? 1.0);
                      setEditCardOffsetX(existing.offsetX ?? 0);
                      setEditCardOffsetY(existing.offsetY ?? 0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold uppercase transition ${
                      editCardSuitSymbol === s
                        ? 'bg-casino-gold text-slate-950 shadow'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
              <div className="h-4 w-px bg-white/15 mx-1" />
              <div className="flex items-center gap-1 overflow-x-auto">
                {FULL_RANKS.map((rk) => (
                  <button
                    key={rk}
                    type="button"
                    onClick={() => {
                      setEditCardRankInput(rk);
                      const newKey = `${activeEditingDeckId}-${editCardSuitSymbol}-${rk}`;
                      setEditingCardKey(newKey);
                      const existing = customCardOverrides[newKey] || {};
                      setEditCardStyleVariant(existing.styleVariant || 'classic');
                      setEditShowBorder(existing.showBorder ?? true);
                      setEditBorderStyle(existing.borderStyle || 'double');
                      setEditCardTintInput(existing.tint || '');
                      setEditCardFaceColor(existing.cardFaceColor || '');
                      setEditCardScale(existing.scale ?? 1.0);
                      setEditCardOffsetX(existing.offsetX ?? 0);
                      setEditCardOffsetY(existing.offsetY ?? 0);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition ${
                      editCardRankInput === rk
                        ? 'bg-amber-400 text-slate-950 shadow'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    {rk}
                  </button>
                ))}
              </div>
            </div>

            {/* Split Screen Layout */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* LEFT SIDE: LIVE CARD PREVIEW WITH ALIGNMENT GRID */}
              <div className="md:col-span-5 bg-black/60 border border-white/10 rounded-2xl p-6 flex flex-col items-center justify-center relative overflow-hidden min-h-[320px]">
                <div className="absolute top-3 left-3 flex items-center gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-widest text-amber-300 font-semibold bg-black/75 px-2 py-0.5 rounded border border-casino-gold/30">
                    Live Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setEditShowGrid(!editShowGrid)}
                    className={`text-[10px] font-semibold px-2 py-0.5 rounded border transition ${
                      editShowGrid
                        ? 'bg-amber-500/20 border-casino-gold text-amber-200'
                        : 'bg-white/5 border-white/15 text-slate-400'
                    }`}
                  >
                    Grid: {editShowGrid ? 'ON' : 'OFF'}
                  </button>
                </div>

                {/* Alignment Grid Lines Overlay */}
                {editShowGrid && (
                  <div className="absolute inset-0 pointer-events-none border border-casino-gold/20 bg-[linear-gradient(to_right,#ffffff0a_1px,transparent_1px),linear-gradient(to_bottom,#ffffff0a_1px,transparent_1px)] bg-[size:16px_16px]" />
                )}

                <div className="relative z-10 my-4 transform scale-110">
                  <CardView
                    card={{
                      id: editingCardKey || `${activeEditingDeckId}-SPADES-A`,
                      suit: ['SPADES', 'HEARTS', 'DIAMONDS', 'CLUBS'].includes(editCardSuitSymbol)
                        ? (editCardSuitSymbol as any)
                        : 'SPADES',
                      rank: (editCardRankInput.trim() || 'A') as any,
                      value: 14,
                    }}
                    size="lg"
                    overrideDeckStyle={deckStyle}
                    overrideBackStyle={backStyle}
                    overrideCornerRankSize={cornerRankSize}
                    overrideCourtArtStyle={courtArtStyle}
                    overrideCardFinish={cardFinish}
                    overrideFourColorSuits={fourColorSuits}
                    overrideCustomOverrides={{
                      [editingCardKey || '']: {
                        rank: editCardRankInput.trim() || undefined,
                        suitSymbol: editCardSuitSymbol,
                        styleVariant: editCardStyleVariant,
                        showBorder: editShowBorder,
                        borderStyle: editBorderStyle,
                        tint: editCardTintInput || undefined,
                        cardFaceColor: editCardFaceColor || undefined,
                        scale: editCardScale,
                        offsetX: editCardOffsetX,
                        offsetY: editCardOffsetY,
                      },
                    }}
                    className="shadow-2xl"
                  />
                </div>

                <div className="text-[11px] font-mono text-slate-400 mt-2 text-center bg-black/80 px-3 py-1.5 rounded-xl border border-white/10 w-full flex items-center justify-between">
                  <span>Scale: {editCardScale.toFixed(2)}x</span>
                  <span>X: {editCardOffsetX}px</span>
                  <span>Y: {editCardOffsetY}px</span>
                </div>
              </div>

              {/* RIGHT SIDE: SIDEBAR WITH TABS */}
              <div className="md:col-span-7 flex flex-col gap-4">
                {/* Sidebar Navigation Tabs */}
                <div className="grid grid-cols-5 gap-1 bg-black/50 border border-white/10 p-1 rounded-xl">
                  {[
                    { id: 'style', label: 'Style' },
                    { id: 'border', label: 'Border' },
                    { id: 'position', label: 'Position' },
                    { id: 'color', label: 'Tint' },
                    { id: 'typography', label: 'Rank' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setEditModalTab(tab.id as any)}
                      className={`py-2 rounded-lg text-xs font-semibold uppercase tracking-wider transition ${
                        editModalTab === tab.id
                          ? 'bg-gradient-to-r from-amber-400 to-yellow-500 text-slate-950 font-bold shadow'
                          : 'text-slate-300 hover:bg-white/5 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {/* Tab Content Box */}
                <div className="bg-black/50 border border-white/10 rounded-2xl p-5 min-h-[250px] flex flex-col justify-between">
                  {/* TAB 1: STYLE & EMBLEM VARIANTS */}
                  {editModalTab === 'style' && (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <label className="text-xs uppercase font-semibold text-casino-gold">
                          Card Art & Suit Style Variant
                        </label>
                        <span className="text-[10px] text-slate-400">
                          {['K', 'Q', 'J'].includes(editCardRankInput) ? 'Select Royal Court Artwork' : 'Select Emblem Vector Style'}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[220px] overflow-y-auto pr-1">
                        {(() => {
                          const isCourt = ['K', 'Q', 'J'].includes(editCardRankInput);
                          const courtOptions = [
                            { id: 'classic', name: 'Classic Silhouette', desc: 'Authentic casino heritage double-headed monarch' },
                            { id: 'ornate', name: 'Victorian Engraved', desc: 'Elaborate damask robes & braided filigree royalty' },
                            { id: 'crowned', name: 'Royal Crowned Sovereign', desc: 'Imperial gold 3D crown with ruby & sapphire jewels' },
                            { id: 'art-deco', name: 'Art Deco Geometric', desc: 'Faceted luxury angles, sunburst rays & stepped crown' },
                            { id: 'minimal', name: 'Minimalist Vector', desc: 'Clean architectural line-art royal crest medallion' },
                          ];
                          const pipOptions = [
                            { id: 'classic', name: 'Classic Silhouette', desc: 'Clean traditional balanced proportions' },
                            { id: 'ornate', name: 'Victorian Engraved', desc: 'Detailed double-lined botanical filigree vines' },
                            { id: 'crowned', name: 'Royal Crowned', desc: 'Emblem surmounted by an imperial jeweled crown' },
                            { id: 'art-deco', name: 'Art Deco Geometric', desc: 'Sharp faceted luxury crystal geometry' },
                            { id: 'minimal', name: 'Minimalist Vector', desc: 'Modern architectural clean dual-line vector' },
                          ];
                          const options = isCourt ? courtOptions : pipOptions;
                          const activeSuit = (['SPADES', 'HEARTS', 'DIAMONDS', 'CLUBS'].includes(editCardSuitSymbol) ? editCardSuitSymbol : 'SPADES') as any;

                          return options.map((st) => {
                            const active = editCardStyleVariant === st.id;
                            return (
                              <button
                                key={st.id}
                                type="button"
                                onClick={() => setEditCardStyleVariant(st.id as any)}
                                className={`p-2.5 rounded-xl border text-left transition flex items-center gap-3 ${
                                  active
                                    ? 'border-casino-gold bg-amber-500/20 text-white shadow-gold'
                                    : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/30'
                                }`}
                              >
                                <div className="w-10 h-14 bg-black/70 rounded-md border border-white/15 p-1 flex items-center justify-center shrink-0 overflow-hidden shadow">
                                  {isCourt ? (
                                    <HeraldicCourtSvg
                                      rank={editCardRankInput as any}
                                      suit={activeSuit}
                                      deckStyle={deckStyle}
                                      styleVariant={st.id as any}
                                      fourColorSuits={fourColorSuits}
                                    />
                                  ) : (
                                    <StyledSuitSvg
                                      suit={activeSuit}
                                      styleVariant={st.id as any}
                                      deckStyle={deckStyle}
                                      fourColorSuits={fourColorSuits}
                                      className="w-7 h-7"
                                    />
                                  )}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="text-xs font-bold truncate">{st.name}</div>
                                  <div className="text-[10px] text-slate-400 line-clamp-2 leading-tight mt-0.5">{st.desc}</div>
                                </div>
                              </button>
                            );
                          });
                        })()}
                      </div>
                    </div>
                  )}

                  {/* TAB 2: BORDER & FRAME */}
                  {editModalTab === 'border' && (
                    <div className="space-y-4 text-xs">
                      <div className="flex items-center justify-between bg-black/40 p-3 rounded-xl border border-white/10">
                        <div>
                          <div className="font-semibold text-white">Show Inner Border Frame</div>
                          <div className="text-[10px] text-slate-400">Display engraved border around card edge</div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditShowBorder(!editShowBorder)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                            editShowBorder ? 'bg-casino-gold text-slate-950' : 'bg-white/10 text-slate-400'
                          }`}
                        >
                          {editShowBorder ? 'Enabled' : 'Hidden'}
                        </button>
                      </div>

                      {editShowBorder && (
                        <div>
                          <label className="block text-slate-300 font-semibold mb-2">Border Line Style</label>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {[
                              { id: 'double', name: 'Double Gold' },
                              { id: 'filigree', name: 'Corner Filigree' },
                              { id: 'hairline', name: 'Fine Hairline' },
                              { id: 'none', name: 'Borderless' },
                            ].map((bs) => (
                              <button
                                key={bs.id}
                                type="button"
                                onClick={() => setEditBorderStyle(bs.id as any)}
                                className={`p-2.5 rounded-xl border text-center text-xs font-semibold transition ${
                                  editBorderStyle === bs.id
                                    ? 'border-casino-gold bg-amber-500/20 text-white shadow'
                                    : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                                }`}
                              >
                                {bs.name}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* TAB 3: POSITION & SCALE */}
                  {editModalTab === 'position' && (
                    <div className="space-y-4 text-xs">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-slate-300 font-semibold">Scale Factor ({editCardScale.toFixed(2)}x)</label>
                          <button
                            type="button"
                            onClick={() => setEditCardScale(1.0)}
                            className="text-[10px] text-casino-gold hover:underline"
                          >
                            Reset 1.0x
                          </button>
                        </div>
                        <input
                          type="range"
                          min="0.7"
                          max="1.5"
                          step="0.05"
                          value={editCardScale}
                          onChange={(e) => setEditCardScale(parseFloat(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-slate-300 font-semibold">X Offset ({editCardOffsetX}px)</label>
                          <button
                            type="button"
                            onClick={() => setEditCardOffsetX(0)}
                            className="text-[10px] text-casino-gold hover:underline"
                          >
                            Reset 0
                          </button>
                        </div>
                        <input
                          type="range"
                          min="-25"
                          max="25"
                          step="1"
                          value={editCardOffsetX}
                          onChange={(e) => setEditCardOffsetX(parseInt(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>

                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-slate-300 font-semibold">Y Offset ({editCardOffsetY}px)</label>
                          <button
                            type="button"
                            onClick={() => setEditCardOffsetY(0)}
                            className="text-[10px] text-casino-gold hover:underline"
                          >
                            Reset 0
                          </button>
                        </div>
                        <input
                          type="range"
                          min="-25"
                          max="25"
                          step="1"
                          value={editCardOffsetY}
                          onChange={(e) => setEditCardOffsetY(parseInt(e.target.value))}
                          className="w-full accent-amber-400 cursor-pointer"
                        />
                      </div>
                    </div>
                  )}

                  {/* TAB 4: COLOR & TINT */}
                  {editModalTab === 'color' && (
                    <div className="space-y-4 text-xs max-h-[220px] overflow-y-auto pr-1">
                      <div>
                        <div className="flex items-center justify-between mb-1.5">
                          <label className="text-slate-300 font-semibold uppercase tracking-wider text-[11px] text-casino-gold">
                            Card Face Surface Color
                          </label>
                          {editCardFaceColor && (
                            <button
                              type="button"
                              onClick={() => setEditCardFaceColor('')}
                              className="text-[10px] text-casino-gold hover:underline"
                            >
                              Reset to Deck Default
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-2">
                          {[
                            { label: 'Deck Default', value: '', desc: 'Original Theme' },
                            { label: 'Vintage Ivory', value: 'linear-gradient(165deg, #fdfbf6 0%, #f7f1e3 58%, #ece1cb 100%)', desc: 'Antique Cream' },
                            { label: 'Obsidian Noir', value: 'linear-gradient(160deg, #191b1f 0%, #101216 55%, #07080a 100%)', desc: 'Matte Carbon' },
                            { label: 'Linen White', value: 'linear-gradient(165deg, #ffffff 0%, #f8fafc 60%, #edf1f6 100%)', desc: 'Vegas Crisp' },
                            { label: 'Monaco Sapphire', value: 'linear-gradient(160deg, #12213d 0%, #0b1528 55%, #060c18 100%)', desc: 'Royal Navy' },
                            { label: 'Macau Ruby', value: 'linear-gradient(160deg, #3d0d16 0%, #24060c 55%, #100205 100%)', desc: 'Velvet Crimson' },
                            { label: 'Emerald Felt', value: 'linear-gradient(160deg, #0e2a1b 0%, #07190f 55%, #030d07 100%)', desc: 'Casino Green' },
                            { label: 'Mughal Gold', value: 'linear-gradient(160deg, #2b200b 0%, #1b1305 55%, #0d0902 100%)', desc: 'Imperial Foil' },
                          ].map((s) => {
                            const active = editCardFaceColor === s.value;
                            return (
                              <button
                                key={s.label}
                                type="button"
                                onClick={() => setEditCardFaceColor(s.value)}
                                className={`p-2 rounded-xl border text-left transition flex flex-col justify-between ${
                                  active
                                    ? 'border-casino-gold bg-amber-500/20 text-white shadow'
                                    : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                                }`}
                              >
                                <div
                                  className="w-full h-4 rounded-md border border-white/20 mb-1.5 shadow-inner"
                                  style={{ background: s.value || 'linear-gradient(165deg, #fdfbf6 0%, #ece1cb 100%)' }}
                                />
                                <div className="text-[11px] font-bold truncate">{s.label}</div>
                                <div className="text-[9px] text-slate-400 truncate">{s.desc}</div>
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="pt-2 border-t border-white/10">
                        <label className="block text-slate-300 font-semibold uppercase tracking-wider text-[11px] text-casino-gold mb-1.5">
                          Ink & Pip Accent Tint
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                          {[
                            { color: '', label: 'Default Ink' },
                            { color: '#f5d77f', label: 'Champagne Gold' },
                            { color: '#d4af37', label: 'Imperial Gold' },
                            { color: '#f43f5e', label: 'Ruby Crimson' },
                            { color: '#38bdf8', label: 'Royal Sky' },
                            { color: '#34d399', label: 'Emerald Mint' },
                            { color: '#c084fc', label: 'Amethyst Violet' },
                            { color: '#18181b', label: 'Deep Obsidian' },
                          ].map((t) => (
                            <button
                              key={t.label}
                              type="button"
                              onClick={() => setEditCardTintInput(t.color)}
                              className={`p-2 rounded-xl border text-center text-[11px] font-semibold transition flex items-center gap-1.5 ${
                                editCardTintInput === t.color
                                  ? 'border-casino-gold bg-amber-500/20 text-white shadow'
                                  : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                              }`}
                            >
                              {t.color ? (
                                <span className="w-3 h-3 rounded-full shrink-0 border border-white/20" style={{ backgroundColor: t.color }} />
                              ) : (
                                <span className="w-3 h-3 rounded-full shrink-0 border border-dashed border-white/40" />
                              )}
                              <span className="truncate">{t.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 5: TYPOGRAPHY */}
                  {editModalTab === 'typography' && (
                    <div className="space-y-4 text-xs">
                      <div>
                        <label className="block text-slate-300 font-semibold mb-1.5">Display Rank Symbol</label>
                        <input
                          type="text"
                          maxLength={3}
                          value={editCardRankInput}
                          onChange={(e) => setEditCardRankInput(e.target.value)}
                          className="w-full bg-black/60 border border-white/15 focus:border-casino-gold rounded-xl px-4 py-3 text-white font-mono text-sm"
                          placeholder="e.g. A, 10, K"
                        />
                        <p className="text-[11px] text-slate-400 mt-1">
                          Customize the rank symbol displayed on corner indices and center card art.
                        </p>
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex items-center gap-3 pt-4 border-t border-white/10 mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setEditCardRankInput('A');
                        setEditCardStyleVariant('classic');
                        setEditShowBorder(true);
                        setEditBorderStyle('double');
                        setEditCardTintInput('');
                        setEditCardFaceColor('');
                        setEditCardScale(1.0);
                        setEditCardOffsetX(0);
                        setEditCardOffsetY(0);
                      }}
                      className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-semibold text-xs transition"
                    >
                      Reset Defaults
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomCardOverrides((prev) => ({
                          ...prev,
                          [editingCardKey || `${activeEditingDeckId}-SPADES-A`]: {
                            rank: editCardRankInput.trim() || undefined,
                            suitSymbol: editCardSuitSymbol,
                            styleVariant: editCardStyleVariant,
                            showBorder: editShowBorder,
                            borderStyle: editBorderStyle,
                            tint: editCardTintInput || undefined,
                            cardFaceColor: editCardFaceColor || undefined,
                            scale: editCardScale !== 1.0 ? editCardScale : undefined,
                            offsetX: editCardOffsetX !== 0 ? editCardOffsetX : undefined,
                            offsetY: editCardOffsetY !== 0 ? editCardOffsetY : undefined,
                          },
                        }));
                        setEditingCardKey(null);
                      }}
                      className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 text-slate-950 font-bold uppercase tracking-wider text-xs shadow-gold transition"
                    >
                      Save & Apply Customization
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      <footer className="max-w-[1520px] mx-auto w-full pt-8 pb-4 text-center text-xs text-slate-500 border-t border-white/10 mt-8">
        Bhabhi Thola — Director Studio
      </footer>
    </div>
  );
}
