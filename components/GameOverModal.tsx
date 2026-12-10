'use client';

import React, { useState, useEffect } from 'react';
import {
  Crown,
  RefreshCw,
  LogOut,
  Flame,
  ShieldCheck,
  Layers,
  AlertTriangle,
  Award,
  Trophy,
  CheckCircle2,
} from 'lucide-react';
import { GameState, DeckType } from '@/lib/types/game';

interface GameOverModalProps {
  isOpen: boolean;
  gameState: GameState;
  playerId: string;
  isHost: boolean;
  onNextRound: () => void;
  onSetDeckType: (deckType: DeckType) => void;
  onLeave: () => void;
  onOpenAuthModal?: () => void;
  onToggleRematchReady?: () => void;
  onOpenLeaderboard?: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  gameState,
  playerId,
  isHost,
  onNextRound,
  onSetDeckType,
  onLeave,
  onOpenAuthModal,
  onToggleRematchReady,
  onOpenLeaderboard,
}) => {
  const [isGuestLimitReached, setIsGuestLimitReached] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const stored = localStorage.getItem('bhabhi_user_profile');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.authProvider === 'guest' && (parsed.guestGamesPlayed || 0) >= 2) {
          setIsGuestLimitReached(true);
        } else {
          setIsGuestLimitReached(false);
        }
      } catch {}
    }
  }, [isOpen]);

  if (!isOpen || gameState.status !== 'game_over') return null;

  const bhabhiPlayer =
    gameState.players.find((p) => p.id === gameState.bhabhiPlayerId || p.isBhabhi) ||
    gameState.players.find((p) => p.cardCount > 0) ||
    gameState.players[0];

  const isSelfBhabhi = bhabhiPlayer?.id === playerId;
  const safePlayers = gameState.players.filter((p) => p.id !== bhabhiPlayer?.id);
  const hostPlayer = gameState.players.find((p) => p.isHost) || gameState.players[0];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/85 backdrop-blur-md animate-fadeIn">
      <div className="relative w-full max-w-lg bg-gradient-to-b from-[#112a1e] via-[#091711] to-[#050b08] border border-casino-gold/75 rounded-3xl p-5 sm:p-6 shadow-[0_24px_64px_rgba(0,0,0,0.9)] text-slate-100 flex flex-col gap-4 overflow-hidden">
        {/* Header */}
        <div className="text-center">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-casino-gold/10 border border-casino-gold/40 text-casino-gold font-display text-xs uppercase tracking-widest mb-1.5">
            <Crown className="w-3.5 h-3.5" />
            <span>Round {gameState.roundNumber} Complete</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-bold font-display tracking-wider text-gold-gradient">
            BHABHI DECLARED
          </h2>
        </div>

        {/* Bhabhi Spotlight */}
        <div className="relative rounded-2xl bg-gradient-to-r from-red-950/65 via-black/75 to-red-950/65 border border-red-500/50 p-4 flex flex-col items-center text-center shadow-inner">
          <div className="relative mb-2.5">
            <img
              src={bhabhiPlayer?.avatarUrl}
              alt={bhabhiPlayer?.name}
              className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border-2 border-red-400 shadow-lg"
            />
            <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-red-600 text-white font-bold text-[10px] uppercase tracking-wider flex items-center gap-1 shadow">
              <Flame className="w-3 h-3" />
              <span>BHABHI</span>
            </div>
          </div>

          <h3 className="text-lg sm:text-xl font-bold text-amber-200 tracking-wide mt-1">
            {isSelfBhabhi ? 'You Are the Bhabhi' : `${bhabhiPlayer?.name} Is the Bhabhi`}
          </h3>
          <p className="text-xs text-red-200/85 mt-0.5">
            {isSelfBhabhi
              ? `Left holding ${bhabhiPlayer?.cardCount || 'the final'} penalty cards.`
              : `Left holding ${bhabhiPlayer?.cardCount || 'the final'} penalty cards.`}
          </p>
        </div>

        {/* Standings */}
        <div className="rounded-xl bg-black/40 border border-white/10 p-3 space-y-1.5">
          <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 flex justify-between px-1">
            <span>Table Standings</span>
            <span>Result</span>
          </div>

          {safePlayers.map((p, idx) => (
            <div
              key={p.id}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-emerald-950/40 border border-emerald-500/25 text-xs"
            >
              <div className="flex items-center gap-2 min-w-0">
                <Award
                  className={`w-4 h-4 shrink-0 ${
                    idx === 0 ? 'text-amber-300' : idx === 1 ? 'text-slate-300' : 'text-amber-700'
                  }`}
                />
                <img
                  src={p.avatarUrl}
                  alt={p.name}
                  className="w-5 h-5 rounded-full object-cover border border-emerald-500/50 shrink-0"
                />
                <span className="font-semibold text-slate-100 truncate">
                  {p.name} {p.id === playerId && '(You)'}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] font-bold text-emerald-300 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-500/35 shrink-0">
                <ShieldCheck className="w-3 h-3" />
                <span>SAFE</span>
              </div>
            </div>
          ))}

          {bhabhiPlayer && (
            <div className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-red-950/45 border border-red-500/35 text-xs">
              <div className="flex items-center gap-2 min-w-0">
                <Flame className="w-4 h-4 text-red-400 shrink-0" />
                <img
                  src={bhabhiPlayer.avatarUrl}
                  alt={bhabhiPlayer.name}
                  className="w-5 h-5 rounded-full object-cover border border-red-500/60 shrink-0"
                />
                <span className="font-bold text-red-200 truncate">
                  {bhabhiPlayer.name} {isSelfBhabhi && '(You)'}
                </span>
              </div>
              <span className="text-[10px] font-mono font-bold text-red-200 bg-red-900/75 px-2 py-0.5 rounded border border-red-500/45 shrink-0">
                {bhabhiPlayer.cardCount} CARDS
              </span>
            </div>
          )}
        </div>

        {/* Deck Toggle */}
        <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-black/45 border border-white/10 text-xs">
          <div className="flex items-center gap-2">
            <Layers className="w-4 h-4 text-casino-gold" />
            <span className="text-slate-300 text-[11px] font-medium">Next Round Deck</span>
          </div>

          {isHost ? (
            <div className="flex items-center gap-1 bg-black/60 p-0.5 rounded-lg border border-casino-gold/30">
              <button
                onClick={() => onSetDeckType('single')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition ${
                  gameState.deckType !== 'double'
                    ? 'bg-casino-gold text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Single (52)
              </button>
              <button
                onClick={() => onSetDeckType('double')}
                className={`px-2.5 py-1 rounded text-[11px] font-bold transition ${
                  gameState.deckType === 'double'
                    ? 'bg-casino-gold text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Double (104)
              </button>
            </div>
          ) : (
            <span className="font-mono font-semibold text-casino-gold text-[11px]">
              {gameState.deckType === 'double' ? 'Double Deck (104)' : 'Single Deck (52)'}
            </span>
          )}
        </div>

        {isGuestLimitReached && (
          <div className="rounded-2xl bg-red-950/75 border border-red-500/60 p-3 text-center space-y-2">
            <div className="flex items-center justify-center gap-1.5 text-amber-300 font-bold text-xs">
              <AlertTriangle className="w-4 h-4 text-amber-400" />
              <span>Guest Trial Complete (2/2 Matches)</span>
            </div>
            <p className="text-[11px] text-red-100">
              Sign in with Google, Email, or Phone to continue playing and record your career standings.
            </p>
            {onOpenAuthModal && (
              <button
                type="button"
                onClick={onOpenAuthModal}
                className="px-4 py-1.5 bg-casino-gold text-slate-950 font-bold text-xs rounded-xl shadow hover:brightness-110 transition"
              >
                Sign In to Continue
              </button>
            )}
          </div>
        )}

        {/* Rematch Readiness & Actions */}
        {(() => {
          const readyIds = gameState.rematchReadyPlayerIds || [];
          const isReady = readyIds.includes(playerId);
          const humanPlayersCount = gameState.players.filter((p) => !p.id.startsWith('bot_')).length;
          return (
            <div className="space-y-2.5 pt-1">
              {humanPlayersCount > 1 && (
                <div className="flex items-center justify-between px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-[11px] text-slate-300">
                  <span>Rematch Votes</span>
                  <span className="font-mono text-emerald-300 font-semibold tabular-nums">
                    {readyIds.length} / {humanPlayersCount} Ready
                  </span>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-2">
                {isHost ? (
                  <button
                    onClick={onNextRound}
                    className="flex-1 min-h-[44px] flex items-center justify-center gap-2 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold font-display tracking-wider uppercase py-3 rounded-xl text-xs sm:text-sm shadow-gold transition"
                  >
                    <RefreshCw className="w-4 h-4" />
                    <span>Deal Round {(gameState.roundNumber || 1) + 1}</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={onToggleRematchReady}
                    className={`flex-1 min-h-[44px] flex items-center justify-center gap-2 py-3 rounded-xl border text-xs font-bold transition ${
                      isReady
                        ? 'bg-emerald-600 border-emerald-400 text-white shadow'
                        : 'bg-black/55 border-casino-gold/45 text-amber-200 hover:bg-amber-500/15'
                    }`}
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    <span>
                      {isReady
                        ? `Ready — Waiting for ${hostPlayer?.name || 'Host'}`
                        : 'Vote Ready for Rematch'}
                    </span>
                  </button>
                )}

                {onOpenLeaderboard && (
                  <button
                    type="button"
                    onClick={onOpenLeaderboard}
                    className="min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-black/55 hover:bg-black/75 border border-casino-gold/45 text-casino-gold font-semibold text-xs transition"
                    title="Parlor Standings"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Standings</span>
                  </button>
                )}

                <button
                  onClick={onLeave}
                  className="min-h-[44px] flex items-center justify-center gap-1.5 px-4 py-3 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-500/45 text-red-200 font-semibold text-xs transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Leave</span>
                </button>
              </div>
            </div>
          );
        })()}
      </div>
    </div>
  );
};
