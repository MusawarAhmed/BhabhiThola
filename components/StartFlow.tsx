'use client';

import React, { useState } from 'react';
import {
  Shield,
  Sparkles,
  UserCheck,
  Layers,
  Palette,
  CreditCard,
  ChevronRight,
  Mail,
  Lock,
  User,
  RotateCcw,
} from 'lucide-react';
import { CASINO_THEMES, ThemeId, CardDeckStyle, CardBackStyle } from '@/lib/theme/types';
import { DeckType } from '@/lib/types/game';
import { useTheme } from '@/lib/theme/theme-context';
import { setAuthSessionToken } from '@/lib/auth/google-client';
import type { UserProfile } from './ProfileModal';
import { CardView } from './CardView';

export const CARD_STYLE_OPTIONS: {
  id: CardDeckStyle;
  backStyle: CardBackStyle;
  name: string;
  subtitle: string;
  previewBg: string;
  previewAccent: string;
}[] = [
  {
    id: 'noir-gold',
    backStyle: 'noir-art-deco',
    name: 'Noir & Gold',
    subtitle: 'Art Deco Foil',
    previewBg: 'bg-zinc-950 border-amber-400/60',
    previewAccent: 'text-amber-300',
  },
  {
    id: 'mughal-gold',
    backStyle: 'mughal-lattice',
    name: 'Mughal Court',
    subtitle: 'Royal Jaali',
    previewBg: 'bg-emerald-950 border-amber-500/60',
    previewAccent: 'text-amber-200',
  },
  {
    id: 'vintage-ivory',
    backStyle: 'vintage-navy-cartouche',
    name: 'Vintage Ivory',
    subtitle: 'Antique Parchment',
    previewBg: 'bg-amber-50 border-amber-700/50',
    previewAccent: 'text-amber-900',
  },
  {
    id: 'midnight-sapphire',
    backStyle: 'sapphire-baroque',
    name: 'Sapphire',
    subtitle: 'Filigree Navy',
    previewBg: 'bg-slate-900 border-sky-400/50',
    previewAccent: 'text-sky-300',
  },
  {
    id: 'obsidian-gold',
    backStyle: 'obsidian-mandala',
    name: 'Obsidian',
    subtitle: 'Stealth Matte',
    previewBg: 'bg-neutral-900 border-yellow-500/50',
    previewAccent: 'text-yellow-400',
  },
  {
    id: 'classic-bicycle',
    backStyle: 'lattice-pattern',
    name: 'Classic Linen',
    subtitle: 'Traditional White',
    previewBg: 'bg-white border-slate-300',
    previewAccent: 'text-slate-800',
  },
  {
    id: 'royal-gold',
    backStyle: 'imperial-ruby',
    name: 'Imperial Ruby',
    subtitle: 'Ruby & Gold',
    previewBg: 'bg-rose-950 border-amber-400/60',
    previewAccent: 'text-amber-300',
  },
  {
    id: 'cyber-neon',
    backStyle: 'cyber-holo',
    name: 'Synthwave Neon',
    subtitle: 'Prism Edition',
    previewBg: 'bg-purple-950 border-cyan-400/60',
    previewAccent: 'text-cyan-300',
  },
];

interface AuthGateProps {
  onGoogleLogin: () => void;
  onEmailAuthSuccess: (profile: UserProfile) => void;
  onGuestContinue: () => void;
  googleLoading?: boolean;
  guestLoading?: boolean;
  authError?: string | null;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onGoogleLogin,
  onEmailAuthSuccess,
  onGuestContinue,
  googleLoading = false,
  guestLoading = false,
  authError = null,
}) => {
  const [authTab, setAuthTab] = useState<'quick' | 'signin' | 'signup'>('quick');
  const [identifier, setIdentifier] = useState('');
  const [alias, setAlias] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const displayError = localError || authError;

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSubmitting(true);
    try {
      const isSignup = authTab === 'signup';
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(
          isSignup
            ? {
                action: 'EMAIL_SIGNUP',
                email: identifier.trim(),
                alias: alias.trim() || undefined,
                password,
              }
            : {
                action: 'PASSWORD_LOGIN',
                identifier: identifier.trim(),
                password,
              }
        ),
      });

      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        setLocalError(data.error || 'Authentication failed. Please check your credentials.');
        return;
      }

      if (data.sessionToken) {
        setAuthSessionToken(data.sessionToken);
      }

      const u = data.user;
      const profile: UserProfile = {
        id: u.id,
        alias: u.alias,
        avatarUrl: u.avatarUrl,
        gender: u.gender || 'male',
        authProvider: u.authProvider || 'email',
        email: u.email || undefined,
        phone: u.phone || undefined,
        identifier: u.email || u.phone || u.alias,
        gamesPlayed: u.gamesPlayed || 0,
        gamesWon: u.gamesWon || 0,
        bhabhiCount: u.bhabhiCount || 0,
        guestGamesPlayed: u.guestGamesPlayed || 0,
        hasPassword: Boolean(u.hasPassword),
        isVerified: Boolean(u.isVerified),
      };

      onEmailAuthSuccess(profile);
    } catch {
      setLocalError('Unable to reach authentication server. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-[radial-gradient(ellipse_at_top,#102a1d_0%,#060b09_60%,#030504_100%)] text-slate-100 flex items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Subtle decorative card fan watermark */}
      <div className="pointer-events-none select-none fixed inset-0 flex items-center justify-center opacity-[0.07]">
        <div className="relative w-[420px] h-[260px]">
          <img
            src="/cards/noir-gold/SPADES-A.png"
            alt=""
            className="w-28 h-40 rounded-xl border border-amber-400/50 absolute left-10 top-6 -rotate-12 shadow-2xl"
          />
          <img
            src="/cards/noir-gold/HEARTS-K.png"
            alt=""
            className="w-28 h-40 rounded-xl border border-amber-400/50 absolute left-36 top-2 shadow-2xl"
          />
          <img
            src="/cards/noir-gold/DIAMONDS-Q.png"
            alt=""
            className="w-28 h-40 rounded-xl border border-amber-400/50 absolute left-60 top-6 rotate-12 shadow-2xl"
          />
        </div>
      </div>

      <div className="relative z-10 w-full max-w-md rounded-2xl border border-casino-gold/25 bg-[#0c1410]/95 backdrop-blur-xl shadow-[0_24px_64px_rgba(0,0,0,0.8)] p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/30 text-amber-300 text-[11px] font-semibold tracking-[0.14em] uppercase">
            <Sparkles className="w-3.5 h-3.5" />
            Royal Card Lounge
          </div>
          <h1 className="text-3xl sm:text-4xl font-display font-bold tracking-wide text-gold-gradient">
            Bhabhi Thola
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Sign in to save match history across devices, or take a seat immediately as a guest.
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/45 border border-white/10 text-xs font-semibold">
          <button
            type="button"
            onClick={() => {
              setAuthTab('quick');
              setLocalError(null);
            }}
            className={`py-2 rounded-lg transition ${
              authTab === 'quick'
                ? 'bg-casino-gold text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Quick Entry
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('signin');
              setLocalError(null);
            }}
            className={`py-2 rounded-lg transition ${
              authTab === 'signin'
                ? 'bg-casino-gold text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab('signup');
              setLocalError(null);
            }}
            className={`py-2 rounded-lg transition ${
              authTab === 'signup'
                ? 'bg-casino-gold text-slate-950 font-bold shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            Create Account
          </button>
        </div>

        {displayError && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-950/60 px-3.5 py-2.5 text-xs text-rose-200">
            {displayError}
          </div>
        )}

        {authTab === 'quick' ? (
          <div className="space-y-3">
            <button
              type="button"
              onClick={onGoogleLogin}
              disabled={googleLoading || guestLoading}
              className="w-full min-h-[46px] flex items-center justify-between px-4 py-3 rounded-xl bg-white text-slate-900 font-semibold text-sm hover:bg-slate-100 disabled:opacity-60 transition-colors shadow"
            >
              <span className="flex items-center gap-3">
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
                  <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
                  <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
                  <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
                </svg>
                {googleLoading ? 'Connecting to Google...' : 'Continue with Google'}
              </span>
              <ChevronRight className="w-4 h-4 text-slate-500" />
            </button>

            <div className="relative py-1.5">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase tracking-wider">
                <span className="bg-[#0c1410] px-2.5 text-slate-500">or</span>
              </div>
            </div>

            <button
              type="button"
              onClick={onGuestContinue}
              disabled={guestLoading || googleLoading}
              className="w-full min-h-[46px] flex items-center justify-between px-4 py-3 rounded-xl border border-white/15 bg-white/5 text-slate-200 font-medium text-sm hover:bg-white/10 disabled:opacity-60 transition-colors"
            >
              <span className="flex items-center gap-3">
                <UserCheck className="w-4 h-4 text-amber-300" />
                {guestLoading ? 'Starting Guest Session...' : 'Play as Guest'}
              </span>
              <span className="text-xs text-slate-400">2 free games</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleEmailSubmit} className="space-y-3">
            {authTab === 'signup' && (
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
                <input
                  type="text"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  placeholder="Display Alias (e.g. RoyalAce)"
                  maxLength={25}
                  className="w-full bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
                />
              </div>
            )}

            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type={authTab === 'signup' ? 'email' : 'text'}
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={authTab === 'signup' ? 'Email address' : 'Email, phone, or alias'}
                className="w-full bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3.5" />
              <input
                type="password"
                required
                minLength={authTab === 'signup' ? 8 : 4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={authTab === 'signup' ? 'Password (min 8 characters)' : 'Password'}
                className="w-full bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-110 disabled:opacity-60 text-slate-950 font-bold text-sm transition shadow-gold"
            >
              {submitting
                ? authTab === 'signup'
                  ? 'Creating Account...'
                  : 'Signing In...'
                : authTab === 'signup'
                ? 'Create Account & Play'
                : 'Sign In & Play'}
            </button>
          </form>
        )}

        <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-1">
          <Shield className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>2 to 8 players · Instant private tables</span>
        </div>
      </div>
    </div>
  );
};

interface TableCustomizerProps {
  deckType: DeckType;
  onDeckTypeChange: (deck: DeckType) => void;
}

export const TableCustomizer: React.FC<TableCustomizerProps> = ({
  deckType,
  onDeckTypeChange,
}) => {
  const {
    themeId,
    setThemeId,
    cardDesign,
    setCardDesign,
    fanDensity,
    setFanDensity,
    hasPersonalOverride,
    resetToHouseStyle,
  } = useTheme();
  const themesList = Object.values(CASINO_THEMES);

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-black/35 backdrop-blur-md p-4 sm:p-5 space-y-5">
      <div className="flex items-center justify-between gap-2 pb-1 border-b border-white/10">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          {hasPersonalOverride ? 'Personal Table Preferences' : 'Lounge House Defaults'}
        </span>
        {hasPersonalOverride && (
          <button
            type="button"
            onClick={resetToHouseStyle}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:text-amber-200 transition"
          >
            <RotateCcw className="w-3 h-3" />
            Reset to House Style
          </button>
        )}
      </div>

      {/* 1. Game Type of Card */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Layers className="w-3.5 h-3.5 text-amber-300" />
            1. Deck Format
          </label>
          <span className="text-xs text-slate-400">
            {deckType === 'single' ? '52 Cards · Classic' : '104 Cards · Marathon'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onDeckTypeChange('single')}
            className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-all ${
              deckType === 'single'
                ? 'border-amber-400/80 bg-amber-500/15 text-white shadow-sm'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className="text-sm font-semibold">Single Deck</div>
            <div className="text-[11px] text-slate-400">52 cards · Standard</div>
          </button>
          <button
            type="button"
            onClick={() => onDeckTypeChange('double')}
            className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-left transition-all ${
              deckType === 'double'
                ? 'border-amber-400/80 bg-amber-500/15 text-white shadow-sm'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className="text-sm font-semibold">Double Deck</div>
            <div className="text-[11px] text-slate-400">104 cards · Extended</div>
          </button>
        </div>
      </div>

      {/* 2. Table Style */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Palette className="w-3.5 h-3.5 text-amber-300" />
          2. Table Cloth
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {themesList.map((tItem) => {
            const active = themeId === tItem.id;
            return (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setThemeId(tItem.id as ThemeId)}
                className={`min-h-[44px] flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-amber-400/80 bg-amber-500/15 text-white shadow-gold'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span
                  className="w-7 h-5 rounded-full p-[2px] shrink-0 border flex items-center justify-center"
                  style={{ background: tItem.railStyle, borderColor: tItem.railBorder }}
                >
                  <span
                    className="w-full h-full rounded-full border border-white/25"
                    style={{ background: tItem.feltStyle }}
                  />
                </span>
                <span className="text-xs font-medium truncate">{tItem.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Card Style */}
      <div className="space-y-2">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <CreditCard className="w-3.5 h-3.5 text-amber-300" />
          3. Card Deck Art
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {CARD_STYLE_OPTIONS.map((cs) => {
            const active = cardDesign.deckStyle === cs.id;
            return (
              <button
                key={cs.id}
                type="button"
                onClick={() =>
                  setCardDesign({
                    ...cardDesign,
                    deckStyle: cs.id,
                    backStyle: cs.backStyle,
                  })
                }
                className={`min-h-[54px] flex items-center gap-2.5 px-2.5 py-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-amber-400/80 bg-amber-500/15 text-white shadow-gold'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <div className="flex items-center -space-x-3 shrink-0">
                  <div className="-rotate-6">
                    <CardView
                      card={{ id: `lobby-${cs.id}`, suit: 'SPADES', rank: 'A', value: 14 }}
                      size="xs"
                      overrideDeckStyle={cs.id}
                    />
                  </div>
                  <div className="rotate-6">
                    <CardView
                      isFaceDown
                      size="xs"
                      overrideBackStyle={cs.backStyle}
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{cs.name}</div>
                  <div className="text-[10px] text-slate-400 truncate">{cs.subtitle}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Quick Readability & Hand Comfort */}
      <div className="pt-2 border-t border-white/10 grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() =>
            setCardDesign({
              ...cardDesign,
              cornerRankSize: cardDesign.cornerRankSize === 'large' ? 'normal' : 'large',
            })
          }
          className={`px-2.5 py-2 rounded-xl border text-left transition ${
            cardDesign.cornerRankSize === 'large'
              ? 'border-amber-400/80 bg-amber-500/15 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <div className="text-[11px] font-semibold">Jumbo Index</div>
          <div className="text-[10px] text-slate-400">
            {cardDesign.cornerRankSize === 'large' ? 'Large numerals' : 'Standard size'}
          </div>
        </button>

        <button
          type="button"
          onClick={() =>
            setCardDesign({
              ...cardDesign,
              fourColorSuits: !cardDesign.fourColorSuits,
            })
          }
          className={`px-2.5 py-2 rounded-xl border text-left transition ${
            cardDesign.fourColorSuits
              ? 'border-amber-400/80 bg-amber-500/15 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <div className="text-[11px] font-semibold">4-Color Suits</div>
          <div className="text-[10px] text-slate-400">
            {cardDesign.fourColorSuits ? '♦ Blue · ♣ Green' : 'Classic 2-color'}
          </div>
        </button>

        <button
          type="button"
          onClick={() => setFanDensity(fanDensity === 'wide' ? 'balanced' : 'wide')}
          className={`px-2.5 py-2 rounded-xl border text-left transition ${
            fanDensity === 'wide'
              ? 'border-amber-400/80 bg-amber-500/15 text-white'
              : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <div className="text-[11px] font-semibold">Card Spacing</div>
          <div className="text-[10px] text-slate-400">
            {fanDensity === 'wide' ? 'Wide fan' : 'Compact fan'}
          </div>
        </button>
      </div>
    </div>
  );
};
