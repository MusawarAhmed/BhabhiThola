'use client';

import React from 'react';
import { Palette, CreditCard, RotateCcw, X, Check, Sliders, Volume2 } from 'lucide-react';
import { CASINO_THEMES, CARD_BACK_OPTIONS, ThemeId, AnimationSettings } from '@/lib/theme/types';
import { useTheme } from '@/lib/theme/theme-context';
import { CARD_STYLE_OPTIONS } from './StartFlow';
import { CardView } from './CardView';
import { playTableSound } from '@/lib/audio/sound-fx';

interface AppearanceModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const AppearanceModal: React.FC<AppearanceModalProps> = ({ isOpen, onClose }) => {
  const {
    themeId,
    setThemeId,
    cardDesign,
    setCardDesign,
    animationSettings,
    setPlayerSoundPack,
    fanDensity,
    setFanDensity,
    hasPersonalOverride,
    resetToHouseStyle,
  } = useTheme();

  if (!isOpen) return null;

  const themesList = Object.values(CASINO_THEMES);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5"
      onClick={onClose}
    >
      <div
        className="bg-[#0b130f] border border-casino-gold/45 rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-casino-gold/15 border border-casino-gold/35">
              <Palette className="w-4 h-4 text-casino-gold" />
            </div>
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg text-gold-gradient">
                Table Cloth, Cards & Play Comfort
              </h3>
              <p className="text-xs text-slate-400">
                Personalize your cards, felt cloth, hand spacing, and sound profile live
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {hasPersonalOverride && (
              <button
                type="button"
                onClick={resetToHouseStyle}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-amber-400/35 bg-amber-500/10 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/20 transition"
              >
                <RotateCcw className="w-3 h-3" />
                <span>House Default</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 transition"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Play Comfort & Legibility */}
        <div className="space-y-2.5 bg-black/35 border border-white/10 rounded-xl p-3.5">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Sliders className="w-3.5 h-3.5 text-casino-gold" />
            Play Comfort & Audio
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() =>
                setCardDesign({
                  ...cardDesign,
                  cornerRankSize: cardDesign.cornerRankSize === 'large' ? 'normal' : 'large',
                })
              }
              className={`p-2.5 rounded-xl border text-left transition ${
                cardDesign.cornerRankSize === 'large'
                  ? 'border-amber-400/85 bg-amber-500/15 text-white'
                  : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="text-xs font-bold">Corner Index Size</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {cardDesign.cornerRankSize === 'large' ? 'Jumbo Numerals' : 'Standard Pro'}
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
              className={`p-2.5 rounded-xl border text-left transition ${
                cardDesign.fourColorSuits
                  ? 'border-amber-400/85 bg-amber-500/15 text-white'
                  : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="text-xs font-bold">Suit Contrast</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {cardDesign.fourColorSuits ? '4-Color (♦ Blue · ♣ Green)' : 'Classic 2-Color'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => setFanDensity(fanDensity === 'wide' ? 'balanced' : 'wide')}
              className={`p-2.5 rounded-xl border text-left transition ${
                fanDensity === 'wide'
                  ? 'border-amber-400/85 bg-amber-500/15 text-white'
                  : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
              }`}
            >
              <div className="text-xs font-bold">Hand Fan Spacing</div>
              <div className="text-[10px] text-slate-400 mt-0.5">
                {fanDensity === 'wide' ? 'Wide Spread' : 'Compact Overlap'}
              </div>
            </button>
          </div>

          <div className="pt-1">
            <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-slate-400 font-semibold mb-1.5">
              <Volume2 className="w-3 h-3 text-casino-gold" />
              <span>Sound Profile</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'classic-vegas', label: 'Card Snap FX' },
                { id: 'minimal-bell', label: 'Minimal Chime' },
                { id: 'muted', label: 'Muted' },
              ].map((sp) => (
                <button
                  key={sp.id}
                  type="button"
                  onClick={() => {
                    const pack = sp.id as AnimationSettings['soundPack'];
                    setPlayerSoundPack(pack);
                    if (pack !== 'muted') playTableSound('card', true, pack);
                  }}
                  className={`py-1.5 px-2.5 rounded-lg border text-[11px] font-semibold transition ${
                    animationSettings.soundPack === sp.id
                      ? 'border-amber-400/85 bg-amber-500/15 text-amber-200'
                      : 'border-white/10 bg-black/40 text-slate-400 hover:text-white'
                  }`}
                >
                  {sp.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table Felt Selection */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <Palette className="w-3.5 h-3.5 text-casino-gold" />
            Table Felt & Rail
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {themesList.map((tItem) => {
              const active = themeId === tItem.id;
              return (
                <button
                  key={tItem.id}
                  type="button"
                  onClick={() => setThemeId(tItem.id as ThemeId)}
                  className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'border-amber-400/85 bg-amber-500/15 text-white shadow-gold'
                      : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div
                    className="w-12 h-9 rounded-full p-1 shrink-0 border flex items-center justify-center"
                    style={{
                      background: tItem.railStyle,
                      borderColor: tItem.railBorder,
                    }}
                  >
                    <div
                      className="w-full h-full rounded-full border border-white/20"
                      style={{ background: tItem.feltStyle }}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">{tItem.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{tItem.tagline}</div>
                  </div>
                  {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Deck Art Selection with Live Miniature Card Previews */}
        <div className="space-y-2.5">
          <label className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-300">
            <CreditCard className="w-3.5 h-3.5 text-casino-gold" />
            Playing Card Deck
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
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
                  className={`flex items-center gap-3 p-2.5 rounded-xl border text-left transition ${
                    active
                      ? 'border-amber-400/85 bg-amber-500/15 text-white shadow-gold'
                      : 'border-white/10 bg-black/40 text-slate-300 hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center -space-x-3 shrink-0 pr-1">
                    <div className="-rotate-6">
                      <CardView
                        card={{ id: 'prev-as', suit: 'SPADES', rank: 'A', value: 14 }}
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
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-bold text-white truncate">{cs.name}</div>
                    <div className="text-[10px] text-slate-400 truncate">{cs.subtitle}</div>
                  </div>
                  {active && <Check className="w-4 h-4 text-amber-300 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Independent Card Back Mix & Match */}
        <div className="space-y-2">
          <label className="text-xs font-semibold uppercase tracking-wider text-slate-300 block">
            Card Back Pattern (Mix & Match)
          </label>
          <div className="grid grid-cols-4 sm:grid-cols-8 gap-1.5">
            {CARD_BACK_OPTIONS.map((bk) => {
              const active = cardDesign.backStyle === bk.id;
              return (
                <button
                  key={bk.id}
                  type="button"
                  onClick={() =>
                    setCardDesign({
                      ...cardDesign,
                      backStyle: bk.id,
                    })
                  }
                  className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 transition ${
                    active
                      ? 'border-amber-400/90 bg-amber-500/15'
                      : 'border-white/10 bg-black/40 hover:border-white/25'
                  }`}
                  title={`${bk.name} — ${bk.subtitle}`}
                >
                  <CardView isFaceDown size="xs" overrideBackStyle={bk.id} className="pointer-events-none" />
                  <span className="text-[9px] text-slate-300 truncate w-full text-center">
                    {bk.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
