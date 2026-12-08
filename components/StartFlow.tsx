'use client';

import React from 'react';
import { Shield, Sparkles, UserCheck, Layers, Palette, CreditCard, ChevronRight } from 'lucide-react';
import { CASINO_THEMES, ThemeId, CardDeckStyle, CardBackStyle } from '@/lib/theme/types';
import { DeckType } from '@/lib/types/game';
import { useTheme } from '@/lib/theme/theme-context';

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
    subtitle: 'Vegas Standard',
    previewBg: 'bg-white border-slate-300',
    previewAccent: 'text-slate-800',
  },
];

interface AuthGateProps {
  onGoogleLogin: () => void;
  onFacebookLogin: () => void;
  onGuestContinue: () => void;
}

export const AuthGate: React.FC<AuthGateProps> = ({
  onGoogleLogin,
  onFacebookLogin,
  onGuestContinue,
}) => {
  return (
    <div className="min-h-[100dvh] bg-[#070b09] text-slate-100 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0d1411]/95 shadow-2xl p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-400/25 text-amber-300 text-xs font-medium tracking-wide">
            <Sparkles className="w-3.5 h-3.5" />
            ROYAL CARD LOUNGE
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-white">
            Bhabhi Thola
          </h1>
          <p className="text-sm text-slate-400">
            Sign in to save your stats and table preferences, or jump straight in as a guest.
          </p>
        </div>

        <div className="space-y-3">
          <button
            type="button"
            onClick={onGoogleLogin}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-white text-slate-900 font-medium text-sm hover:bg-slate-100 transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="w-5 h-5 rounded-full bg-slate-100 flex items-center justify-center text-xs font-bold text-slate-800">
                G
              </span>
              Continue with Google
            </span>
            <ChevronRight className="w-4 h-4 text-slate-500" />
          </button>

          <button
            type="button"
            onClick={onFacebookLogin}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl bg-[#1877F2] text-white font-medium text-sm hover:bg-[#166fe5] transition-colors"
          >
            <span className="flex items-center gap-3">
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs font-bold">
                f
              </span>
              Continue with Facebook
            </span>
            <ChevronRight className="w-4 h-4 text-white/80" />
          </button>

          <div className="relative py-2">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-white/10" />
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-[#0d1411] px-2 text-slate-500">or</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onGuestContinue}
            className="w-full flex items-center justify-between px-4 py-3 rounded-xl border border-white/15 bg-white/5 text-slate-200 font-medium text-sm hover:bg-white/10 transition-colors"
          >
            <span className="flex items-center gap-3">
              <UserCheck className="w-4 h-4 text-amber-300" />
              Continue as Guest
            </span>
            <span className="text-xs text-slate-400">2 free games</span>
          </button>
        </div>

        <div className="flex items-center justify-center gap-2 text-xs text-slate-500 pt-2">
          <Shield className="w-3.5 h-3.5 text-emerald-400/80" />
          <span>Instant matchmaking · No download required</span>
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
  const { themeId, setThemeId, cardDesign, setCardDesign } = useTheme();
  const themesList = Object.values(CASINO_THEMES);

  return (
    <div className="w-full rounded-2xl border border-white/10 bg-black/35 backdrop-blur-md p-4 sm:p-5 space-y-5">
      {/* 1. Game Type of Card */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Layers className="w-3.5 h-3.5 text-amber-300" />
            1. Game Type
          </label>
          <span className="text-xs text-slate-400">
            {deckType === 'single' ? '52 Cards · Classic' : '104 Cards · Extended'}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => onDeckTypeChange('single')}
            className={`px-3.5 py-2.5 rounded-xl border text-left transition-all ${
              deckType === 'single'
                ? 'border-amber-400/70 bg-amber-500/15 text-white'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className="text-sm font-medium">Single Deck</div>
            <div className="text-[11px] text-slate-400">52 cards · Standard</div>
          </button>
          <button
            type="button"
            onClick={() => onDeckTypeChange('double')}
            className={`px-3.5 py-2.5 rounded-xl border text-left transition-all ${
              deckType === 'double'
                ? 'border-amber-400/70 bg-amber-500/15 text-white'
                : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
            }`}
          >
            <div className="text-sm font-medium">Double Deck</div>
            <div className="text-[11px] text-slate-400">104 cards · Marathon</div>
          </button>
        </div>
      </div>

      {/* 2. Table Style */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <Palette className="w-3.5 h-3.5 text-amber-300" />
          2. Table Style
        </label>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
          {themesList.map((tItem) => {
            const active = themeId === tItem.id;
            return (
              <button
                key={tItem.id}
                type="button"
                onClick={() => setThemeId(tItem.id as ThemeId)}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/15 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span
                  className="w-4 h-4 rounded-full shrink-0 border border-white/30"
                  style={{ background: tItem.feltStyle }}
                />
                <span className="text-xs font-medium truncate">{tItem.name.split(' ')[0]}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Card Style */}
      <div className="space-y-2.5">
        <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
          <CreditCard className="w-3.5 h-3.5 text-amber-300" />
          3. Card Style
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
                className={`flex items-center gap-2.5 px-3 py-2 rounded-xl border text-left transition-all ${
                  active
                    ? 'border-amber-400/70 bg-amber-500/15 text-white'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'
                }`}
              >
                <span
                  className={`w-4 h-5 rounded-[3px] border shrink-0 flex items-center justify-center text-[9px] font-bold ${cs.previewBg} ${cs.previewAccent}`}
                >
                  ♠
                </span>
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{cs.name}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
