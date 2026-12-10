'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Trophy, Flame, History, X, RefreshCw, ShieldCheck } from 'lucide-react';
import type { PublicChampionEntry, RecentMatchEntry } from '@/app/api/leaderboard/route';

interface LeaderboardModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlayerId?: string;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  isOpen,
  onClose,
  currentPlayerId,
}) => {
  const [tab, setTab] = useState<'champions' | 'bhabhi' | 'matches'>('champions');
  const [champions, setChampions] = useState<PublicChampionEntry[]>([]);
  const [bhabhiHall, setBhabhiHall] = useState<PublicChampionEntry[]>([]);
  const [recentMatches, setRecentMatches] = useState<RecentMatchEntry[]>([]);
  const [loading, setLoading] = useState(false);

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/leaderboard', { cache: 'no-store' });
      const data = await res.json();
      if (data.success) {
        setChampions(data.topChampions || []);
        setBhabhiHall(data.bhabhiHall || []);
        setRecentMatches(data.recentMatches || []);
      }
    } catch {
      // keep existing state cleanly
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadLeaderboard();
    }
  }, [isOpen, loadLeaderboard]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[#0b130f] border border-casino-gold/55 rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[88vh] flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-casino-gold/15 border border-casino-gold/40 flex items-center justify-center">
              <Trophy className="w-4 h-4 text-casino-gold" />
            </div>
            <div>
              <h3 className="font-display font-bold text-lg text-gold-gradient leading-tight">
                Parlor Standings
              </h3>
              <p className="text-[11px] text-slate-400">
                Global champions, reigning Bhabhi records, and recent tables
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={loadLeaderboard}
              disabled={loading}
              className="w-8 h-8 rounded-lg bg-black/50 border border-white/15 hover:border-casino-gold/60 text-slate-300 hover:text-casino-gold flex items-center justify-center transition"
              title="Refresh Standings"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg bg-black/50 border border-white/15 hover:border-white/40 text-slate-400 hover:text-white flex items-center justify-center transition"
              title="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-black/60 border border-white/10">
          <button
            type="button"
            onClick={() => setTab('champions')}
            className={`min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              tab === 'champions'
                ? 'bg-casino-gold text-slate-950 shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5" />
            <span>Champions</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('bhabhi')}
            className={`min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              tab === 'bhabhi'
                ? 'bg-red-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Bhabhi Crown</span>
          </button>

          <button
            type="button"
            onClick={() => setTab('matches')}
            className={`min-h-[36px] flex items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition ${
              tab === 'matches'
                ? 'bg-emerald-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            <span>Recent Tables</span>
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-[240px] max-h-[50vh] overflow-y-auto space-y-2 pr-1">
          {loading && champions.length === 0 && recentMatches.length === 0 ? (
            <div className="text-center py-12 text-xs text-slate-400">
              Loading parlor records...
            </div>
          ) : tab === 'champions' ? (
            champions.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-400 space-y-1">
                <p className="font-semibold text-slate-200">No ranked rounds finished yet.</p>
                <p>Complete a match at any table to claim the top rank.</p>
              </div>
            ) : (
              champions.map((entry, idx) => {
                const isSelf = entry.id === currentPlayerId;
                return (
                  <div
                    key={entry.id}
                    className={`flex items-center justify-between px-3 py-2.5 rounded-xl border text-xs ${
                      isSelf
                        ? 'bg-amber-500/15 border-amber-400/50'
                        : 'bg-black/45 border-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`w-6 text-center font-mono font-bold tabular-nums shrink-0 ${
                          idx === 0
                            ? 'text-amber-300'
                            : idx === 1
                            ? 'text-slate-200'
                            : idx === 2
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}
                      >
                        #{idx + 1}
                      </span>
                      <img
                        src={entry.avatarUrl}
                        alt={entry.alias}
                        className="w-8 h-8 rounded-full object-cover border border-casino-gold/50 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold text-white truncate">
                          {entry.alias} {isSelf && '(You)'}
                        </div>
                        <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                          {entry.gamesPlayed} played · {entry.winRate}% safe rate
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono tabular-nums shrink-0">
                      <div className="text-emerald-300 font-bold flex items-center gap-1 justify-end">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        <span>{entry.gamesWon}</span>
                      </div>
                      <div className="text-[10px] text-slate-500">wins</div>
                    </div>
                  </div>
                );
              })
            )
          ) : tab === 'bhabhi' ? (
            bhabhiHall.length === 0 ? (
              <div className="text-center py-10 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-400 space-y-1">
                <p className="font-semibold text-slate-200">No Bhabhi crowns claimed yet.</p>
                <p>The last cardholder at the end of a round enters this list.</p>
              </div>
            ) : (
              bhabhiHall.map((entry, idx) => (
                <div
                  key={entry.id}
                  className="flex items-center justify-between px-3 py-2.5 rounded-xl bg-red-950/25 border border-red-500/25 text-xs"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="w-6 text-center font-mono font-bold tabular-nums text-red-400 shrink-0">
                      #{idx + 1}
                    </span>
                    <img
                      src={entry.avatarUrl}
                      alt={entry.alias}
                      className="w-8 h-8 rounded-full object-cover border border-red-400/60 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold text-red-100 truncate">
                        {entry.alias} {entry.id === currentPlayerId && '(You)'}
                      </div>
                      <div className="text-[11px] text-slate-400 font-mono tabular-nums">
                        {entry.gamesPlayed} matches · {entry.gamesWon} safe escapes
                      </div>
                    </div>
                  </div>

                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-red-300 font-bold flex items-center gap-1 justify-end">
                      <Flame className="w-3.5 h-3.5" />
                      <span>{entry.bhabhiCount}</span>
                    </div>
                    <div className="text-[10px] text-red-300/65">Bhabhi</div>
                  </div>
                </div>
              ))
            )
          ) : recentMatches.length === 0 ? (
            <div className="text-center py-10 px-4 rounded-xl bg-black/40 border border-white/10 text-xs text-slate-400 space-y-1">
              <p className="font-semibold text-slate-200">No completed tables yet.</p>
              <p>Finish a match to log its summary here.</p>
            </div>
          ) : (
            recentMatches.map((m) => (
              <div
                key={m.roomId}
                className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-black/45 border border-white/10 text-xs"
              >
                <div className="space-y-0.5 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-casino-gold tracking-wider">
                      {m.roomCode}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-300 font-mono tabular-nums">
                      Round {m.roundNumber}
                    </span>
                    <span className="text-slate-500">·</span>
                    <span className="text-slate-400">{m.deckType}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {m.playerCount} seated players
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold text-red-300 flex items-center gap-1 justify-end">
                    <Flame className="w-3 h-3" />
                    <span>{m.bhabhiName}</span>
                  </div>
                  <div className="text-[10px] text-slate-500">Declared Bhabhi</div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
