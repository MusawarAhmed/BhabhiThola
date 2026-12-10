import { AnimationSettings } from '@/lib/theme/types';

export type SoundEffectType = 'card' | 'deal' | 'thola' | 'win' | 'safe' | 'turn' | 'error';
export type SoundPack = AnimationSettings['soundPack'];

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

export function playTableSound(
  type: SoundEffectType,
  enabled = true,
  soundPack: SoundPack = 'classic-vegas'
) {
  if (!enabled || soundPack === 'muted') return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const isMinimal = soundPack === 'minimal-bell';

    if (type === 'card') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isMinimal ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(isMinimal ? 620 : 340, now);
      osc.frequency.exponentialRampToValueAtTime(isMinimal ? 440 : 140, now + 0.075);
      gain.gain.setValueAtTime(isMinimal ? 0.1 : 0.22, now);
      gain.gain.exponentialRampToValueAtTime(0.008, now + 0.075);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.08);
      return;
    }

    if (type === 'deal') {
      const notes = isMinimal ? [523.25, 587.33, 659.25, 783.99] : [280, 325, 370, 415];
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = isMinimal ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        if (!isMinimal) {
          osc.frequency.exponentialRampToValueAtTime(150, now + idx * 0.07 + 0.055);
        }
        gain.gain.setValueAtTime(isMinimal ? 0.08 : 0.14, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.07 + 0.06);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.065);
      });
      return;
    }

    if (type === 'thola') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isMinimal ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(isMinimal ? 240 : 175, now);
      osc.frequency.exponentialRampToValueAtTime(isMinimal ? 110 : 58, now + 0.34);
      gain.gain.setValueAtTime(isMinimal ? 0.16 : 0.32, now);
      gain.gain.exponentialRampToValueAtTime(0.01, now + 0.34);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.35);
      return;
    }

    if (type === 'safe') {
      const chord = isMinimal ? [587.33, 783.99, 987.77] : [523.25, 659.25, 783.99, 1046.5];
      chord.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.07);
        gain.gain.setValueAtTime(isMinimal ? 0.1 : 0.15, now + idx * 0.07);
        gain.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.07 + 0.22);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.07);
        osc.stop(now + idx * 0.07 + 0.23);
      });
      return;
    }

    if (type === 'turn') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(isMinimal ? 659.25 : 587.33, now);
      osc.frequency.exponentialRampToValueAtTime(isMinimal ? 783.99 : 880, now + 0.12);
      gain.gain.setValueAtTime(isMinimal ? 0.07 : 0.11, now);
      gain.gain.exponentialRampToValueAtTime(0.006, now + 0.14);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.15);
      return;
    }

    if (type === 'error') {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = isMinimal ? 'triangle' : 'square';
      osc.frequency.setValueAtTime(140, now);
      osc.frequency.exponentialRampToValueAtTime(95, now + 0.09);
      gain.gain.setValueAtTime(isMinimal ? 0.05 : 0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.008, now + 0.09);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 0.1);
      return;
    }

    if (type === 'win') {
      [440, 554.37, 659.25].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.08);
        gain.gain.setValueAtTime(isMinimal ? 0.1 : 0.16, now + idx * 0.08);
        gain.gain.exponentialRampToValueAtTime(0.008, now + idx * 0.08 + 0.2);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.08);
        osc.stop(now + idx * 0.08 + 0.21);
      });
    }
  } catch {
    // Ignore autoplay restriction errors
  }
}
