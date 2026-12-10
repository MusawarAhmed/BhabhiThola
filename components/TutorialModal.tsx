'use client';

import React, { useState } from 'react';
import { Crown, CheckCircle2, ArrowRight, RotateCcw, X, Sparkles, Flame, Shield } from 'lucide-react';
import { Card } from '@/lib/types/game';
import { CardView } from './CardView';
import { playTableSound } from '@/lib/audio/sound-fx';

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  soundEnabled?: boolean;
}

interface LessonConfig {
  step: number;
  title: string;
  subtitle: string;
  suitLedLabel: string;
  tableCards: { name: string; card: Card }[];
  hand: Card[];
  correctCardId: string;
  hintWrong: string;
  successMessage: string;
}

const LESSONS: LessonConfig[] = [
  {
    step: 1,
    title: 'Lesson 1: Trick 1 Safe Opening',
    subtitle: 'Holding the Ace of Spades? You must lead it. Trick 1 never triggers a Thola penalty.',
    suitLedLabel: 'Open with A♠',
    tableCards: [],
    hand: [
      { id: 'tut-as', suit: 'SPADES', rank: 'A', value: 14 },
      { id: 'tut-9h', suit: 'HEARTS', rank: '9', value: 9 },
      { id: 'tut-4d', suit: 'DIAMONDS', rank: '4', value: 4 },
    ],
    correctCardId: 'tut-as',
    hintWrong: 'Only the Ace of Spades (A♠) can open Trick 1.',
    successMessage:
      'Nice! Even if an opponent is void in Spades on Trick 1, cards discard safely with zero Thola penalty.',
  },
  {
    step: 2,
    title: 'Lesson 2: Drop a Thola Penalty',
    subtitle: 'Hearts are led (Q♥ on table) and you have zero Hearts. Dump your highest dangerous card!',
    suitLedLabel: 'Led: ♥ HEARTS',
    tableCards: [
      { name: 'Zara', card: { id: 'tut-qh', suit: 'HEARTS', rank: 'Q', value: 12 } },
      { name: 'Bilal', card: { id: 'tut-7h', suit: 'HEARTS', rank: '7', value: 7 } },
    ],
    hand: [
      { id: 'tut-ac', suit: 'CLUBS', rank: 'A', value: 14 },
      { id: 'tut-6c', suit: 'CLUBS', rank: '6', value: 6 },
      { id: 'tut-3d', suit: 'DIAMONDS', rank: '3', value: 3 },
    ],
    correctCardId: 'tut-ac',
    hintWrong: 'Tip: You are guaranteed to trigger a Thola—purge your highest card (A♣) so you never get stuck holding it later!',
    successMessage:
      'THOLA! Zara held the highest Heart (Q♥), so she picks up the entire trick while you drop your dangerous Ace!',
  },
  {
    step: 3,
    title: 'Lesson 3: Duck & Finish SAFE',
    subtitle: 'Clubs are led with K♣ already on table. You have 1 card left after this—avoid winning the trick!',
    suitLedLabel: 'Led: ♣ CLUBS',
    tableCards: [
      { name: 'Ahmed', card: { id: 'tut-kc', suit: 'CLUBS', rank: 'K', value: 13 } },
    ],
    hand: [
      { id: 'tut-8c', suit: 'CLUBS', rank: '8', value: 8 },
      { id: 'tut-2s', suit: 'SPADES', rank: '2', value: 2 },
    ],
    correctCardId: 'tut-8c',
    hintWrong: 'You must follow the led suit (♣ Clubs) since you hold the 8♣.',
    successMessage:
      'Clean duck! 8♣ stays safely below K♣, leaving Ahmed in the lead while you set up an easy final card exit to become SAFE.',
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({
  isOpen,
  onClose,
  soundEnabled = true,
}) => {
  const [lessonIdx, setLessonIdx] = useState(0);
  const [completedStep, setCompletedStep] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!isOpen) return null;

  const lesson = LESSONS[lessonIdx];
  const isFinalLesson = lessonIdx === LESSONS.length - 1;

  const handlePickCard = (card: Card) => {
    if (completedStep) return;
    if (card.id === lesson.correctCardId) {
      playTableSound(lessonIdx === 1 ? 'thola' : lessonIdx === 2 ? 'safe' : 'win', soundEnabled);
      setCompletedStep(true);
      setFeedback(lesson.successMessage);
    } else {
      playTableSound('error', soundEnabled);
      setFeedback(lesson.hintWrong);
    }
  };

  const handleNext = () => {
    if (isFinalLesson) {
      setLessonIdx(0);
      setCompletedStep(false);
      setFeedback(null);
      onClose();
      return;
    }
    playTableSound('card', soundEnabled);
    setLessonIdx((prev) => prev + 1);
    setCompletedStep(false);
    setFeedback(null);
  };

  const handleRestart = () => {
    setLessonIdx(0);
    setCompletedStep(false);
    setFeedback(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="bg-[#0b130f] border border-casino-gold/60 rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl flex flex-col gap-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-casino-gold" />
            <span className="font-display font-bold text-base text-gold-gradient">
              30-Second Interactive Tutorial
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-mono text-slate-400 tabular-nums">
              {lessonIdx + 1} / {LESSONS.length}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="text-slate-400 hover:text-white p-1 rounded-lg"
              title="Close Tutorial"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Lesson Prompt */}
        <div>
          <h4 className="text-sm sm:text-base font-bold text-white">{lesson.title}</h4>
          <p className="text-xs text-slate-300 mt-1 leading-relaxed">{lesson.subtitle}</p>
        </div>

        {/* Mini Felt Preview */}
        <div
          className="rounded-2xl bg-gradient-to-b from-[#135435] to-[#082919] border border-casino-gold/45 p-4 flex flex-col items-center gap-3 shadow-[inset_0_0_32px_rgba(0,0,0,0.65)] relative overflow-hidden"
        >
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.06]"
            style={{
              backgroundImage:
                'repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 3px), repeating-linear-gradient(-45deg, #000000 0, #000000 1px, transparent 1px, transparent 3px)',
            }}
          />
          <div className="text-[11px] font-mono font-semibold text-amber-200 bg-black/65 px-3 py-1 rounded-full border border-casino-gold/35 relative z-10">
            {lesson.suitLedLabel}
          </div>

          <div className="min-h-[86px] flex items-center justify-center gap-3 relative z-10">
            {lesson.tableCards.length === 0 && !completedStep ? (
              <div className="w-14 h-[78px] rounded-[7px] border border-dashed border-amber-300/45 bg-black/20 flex items-center justify-center text-[10px] font-display uppercase tracking-wider text-amber-200/75">
                Lead
              </div>
            ) : (
              <>
                {lesson.tableCards.map((tc) => (
                  <div key={tc.card.id} className="flex flex-col items-center gap-1">
                    <CardView card={tc.card} size="sm" isTableCard />
                    <span className="text-[10px] text-slate-200 font-semibold">{tc.name}</span>
                  </div>
                ))}
                {completedStep && (
                  <div className="flex flex-col items-center gap-1 animate-fadeIn">
                    <CardView
                      card={lesson.hand.find((c) => c.id === lesson.correctCardId)!}
                      size="sm"
                      isTableCard
                      className="ring-2 ring-amber-400"
                    />
                    <span className="text-[10px] text-amber-300 font-bold">You</span>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        {/* Interactive Hand */}
        <div>
          <div className="text-[11px] text-slate-400 mb-2 text-center">
            {completedStep ? 'Play complete' : 'Tap the best card to play:'}
          </div>
          <div className="flex items-center justify-center gap-2.5">
            {lesson.hand.map((card) => {
              const isPlayed = completedStep && card.id === lesson.correctCardId;
              return (
                <div
                  key={card.id}
                  className={`transition-all duration-200 ${
                    isPlayed ? 'opacity-25 scale-90 pointer-events-none' : 'hover:-translate-y-2'
                  }`}
                >
                  <CardView
                    card={card}
                    size="md"
                    isPlayable={!completedStep}
                    onClick={() => handlePickCard(card)}
                  />
                </div>
              );
            })}
          </div>
        </div>

        {/* Feedback */}
        {feedback && (
          <div
            className={`p-3 rounded-xl border text-xs flex items-start gap-2 ${
              completedStep
                ? 'bg-emerald-950/75 border-emerald-500/50 text-emerald-100'
                : 'bg-amber-950/70 border-amber-500/45 text-amber-100'
            }`}
          >
            {completedStep ? (
              lessonIdx === 1 ? (
                <Flame className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
              ) : (
                <Shield className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              )
            ) : (
              <CheckCircle2 className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            )}
            <span>{feedback}</span>
          </div>
        )}

        {/* Footer Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={handleRestart}
            className="min-h-[40px] px-3 py-2 rounded-xl bg-black/50 border border-white/15 hover:border-white/30 text-slate-300 text-xs font-semibold flex items-center gap-1.5 transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Restart</span>
          </button>

          {completedStep && (
            <button
              type="button"
              onClick={handleNext}
              className="flex-1 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 text-xs font-bold uppercase tracking-wider flex items-center justify-center gap-1.5 shadow-gold hover:brightness-105 transition"
            >
              <span>{isFinalLesson ? 'Finish & Play' : 'Next Lesson'}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
