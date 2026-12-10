'use client';

import React, { useEffect, useRef } from 'react';
import { Layers, Sparkles } from 'lucide-react';
import { DeckType } from '@/lib/types/game';

import { AnimationSettings } from '@/lib/theme/types';

interface DealerMachineProps {
  isDealing: boolean;
  deckType?: DeckType;
  soundEnabled?: boolean;
  soundPack?: AnimationSettings['soundPack'];
  dealStyle?: AnimationSettings['dealStyle'];
}

export const DealerMachine: React.FC<DealerMachineProps> = ({
  isDealing,
  deckType = 'single',
  soundEnabled = true,
  soundPack = 'classic-vegas',
  dealStyle = 'smooth-ribbon',
}) => {
  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    if (!isDealing || !soundEnabled || soundPack === 'muted') return;

    try {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      audioContextRef.current = ctx;
      const isMinimal = soundPack === 'minimal-bell';

      const playRiffle = () => {
        const now = ctx.currentTime;
        const step = dealStyle === 'tactile-snap' ? 0.032 : 0.045;
        for (let i = 0; i < 16; i++) {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          const filter = ctx.createBiquadFilter();

          osc.type = isMinimal ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime((isMinimal ? 320 : 140) + Math.random() * 200, now + i * step);

          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(800 + Math.random() * 400, now + i * step);

          gain.gain.setValueAtTime(isMinimal ? 0.018 : 0.035, now + i * step);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * step + 0.035);

          osc.connect(filter);
          filter.connect(gain);
          gain.connect(ctx.destination);

          osc.start(now + i * step);
          osc.stop(now + i * step + 0.04);
        }
      };

      const playCardSnap = (delaySec: number) => {
        const t = ctx.currentTime + delaySec;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(isMinimal ? 660 : 560, t);
        osc.frequency.exponentialRampToValueAtTime(isMinimal ? 330 : 120, t + 0.07);

        gain.gain.setValueAtTime(isMinimal ? 0.035 : 0.07, t);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t);
        osc.stop(t + 0.08);
      };

      playRiffle();
      playCardSnap(0.95);
      playCardSnap(1.2);
      playCardSnap(1.45);
      playCardSnap(1.7);
      playCardSnap(1.95);

      return () => {
        try {
          ctx.close();
        } catch {}
      };
    } catch {}
  }, [isDealing, soundEnabled, soundPack, dealStyle]);

  if (!isDealing) return null;

  const totalCards = deckType === 'double' ? 104 : 52;
  const dealDuration = dealStyle === 'tactile-snap' ? '0.45s' : dealStyle === 'casino-pitch' ? '0.6s' : '0.75s';

  return (
    <div className="absolute inset-0 z-40 pointer-events-none flex items-center justify-center">
      <div className="absolute inset-0 bg-black/45 backdrop-blur-[2px] transition-opacity duration-300" />

      <div className="relative z-50 flex flex-col items-center animate-fadeIn">
        {/* Mahogany & Brass Dealing Shoe */}
        <div className="relative w-52 sm:w-56 h-28 sm:h-32 rounded-2xl bg-gradient-to-b from-[#2f1a0a] via-[#1c0f06] to-[#0d0703] border-2 border-casino-gold shadow-[0_12px_40px_rgba(0,0,0,0.9)] p-3 flex flex-col justify-between overflow-hidden">
          <div className="absolute top-2 left-2 w-1.5 h-1.5 rounded-full bg-casino-gold/70" />
          <div className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-casino-gold/70" />
          <div className="absolute bottom-2 left-2 w-1.5 h-1.5 rounded-full bg-casino-gold/70" />
          <div className="absolute bottom-2 right-2 w-1.5 h-1.5 rounded-full bg-casino-gold/70" />

          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-casino-gold" />
              <span className="text-[10px] font-mono tracking-widest text-casino-gold uppercase font-bold">
                CARD SHOE
              </span>
            </div>
            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-black/50 border border-casino-gold/30 text-amber-200 font-semibold">
              {totalCards}
            </span>
          </div>

          <div className="relative w-full h-11 rounded-lg bg-black/75 border border-casino-gold/35 flex items-center justify-center overflow-hidden">
            <div className="relative flex items-center justify-center gap-2">
              <div className="w-8 h-10 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold/60 shadow transform -rotate-6 flex items-center justify-center text-casino-gold text-xs font-display">
                ♠
              </div>
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <div className="w-8 h-10 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold/60 shadow transform rotate-6 flex items-center justify-center text-casino-gold text-xs font-display">
                ♥
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between px-1">
            <span className="text-[10px] font-mono text-emerald-300 font-semibold tracking-wider">
              SHUFFLING & DEALING
            </span>
            <span className="text-[10px] font-mono text-casino-gold font-bold">
              {deckType === 'double' ? '2X' : '1X'}
            </span>
          </div>
        </div>

        {/* Flying Card Dispersion */}
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-south" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-south [animation-delay:0.3s]" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-west [animation-delay:0.1s]" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-west [animation-delay:0.4s]" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-north [animation-delay:0.2s]" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-north [animation-delay:0.5s]" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-east [animation-delay:0.25s]" />
        <div style={{ animationDuration: dealDuration }} className="absolute w-8 h-12 rounded bg-gradient-to-br from-rose-950 to-amber-950 border border-casino-gold shadow-2xl animate-deal-east [animation-delay:0.55s]" />
      </div>
    </div>
  );
};
