'use client';

import React from 'react';
import { Card } from '@/lib/types/game';
import { useTheme } from '@/lib/theme/theme-context';
import { CardDeckStyle, CardBackStyle, CardFinishStyle, CardCustomOverride } from '@/lib/theme/types';

interface CardViewProps {
  card?: Card;
  isFaceDown?: boolean;
  isPlayable?: boolean;
  isDimmed?: boolean;
  isSelected?: boolean;
  isTableCard?: boolean;
  onClick?: () => void;
  onDoubleClick?: () => void;
  className?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  overrideDeckStyle?: CardDeckStyle;
  overrideBackStyle?: CardBackStyle;
  overrideCornerRankSize?: 'normal' | 'large';
  overrideCourtArtStyle?: 'vintage-illustrated' | 'minimal-vector';
  overrideCardFinish?: CardFinishStyle;
  overrideFourColorSuits?: boolean;
  overrideCustomOverrides?: Record<string, CardCustomOverride>;
}

interface DeckPalette {
  surface: string;
  innerFrame: string;
  outerBorder: string;
  redInk: string;
  blackInk: string;
  goldHex: string;
  courtBg: string;
  isDarkFace: boolean;
  highlightEdge: string;
}

function getDeckPalette(deckStyle: CardDeckStyle): DeckPalette {
  switch (deckStyle) {
    case 'noir-gold':
      return {
        surface: 'linear-gradient(160deg, #1b1e26 0%, #111318 55%, #090b0e 100%)',
        innerFrame: 'rgba(229, 193, 94, 0.34)',
        outerBorder: '#d4af37',
        redInk: '#fb7185',
        blackInk: '#f5d77f',
        goldHex: '#e5c15e',
        courtBg: 'rgba(212, 175, 55, 0.08)',
        isDarkFace: true,
        highlightEdge: 'inset 0 1px 0 rgba(245, 215, 127, 0.35)',
      };
    case 'mughal-gold':
      return {
        surface: 'linear-gradient(160deg, #1f140e 0%, #140c08 55%, #0b0604 100%)',
        innerFrame: 'rgba(245, 196, 81, 0.36)',
        outerBorder: '#d9a441',
        redInk: '#f43f5e',
        blackInk: '#fde68a',
        goldHex: '#f5c451',
        courtBg: 'rgba(245, 196, 81, 0.09)',
        isDarkFace: true,
        highlightEdge: 'inset 0 1px 0 rgba(253, 230, 138, 0.35)',
      };
    case 'midnight-sapphire':
      return {
        surface: 'linear-gradient(160deg, #162238 0%, #0e1729 55%, #080d18 100%)',
        innerFrame: 'rgba(147, 197, 253, 0.34)',
        outerBorder: '#e2c16b',
        redInk: '#fb7185',
        blackInk: '#f3d98b',
        goldHex: '#e2c16b',
        courtBg: 'rgba(56, 189, 248, 0.07)',
        isDarkFace: true,
        highlightEdge: 'inset 0 1px 0 rgba(226, 193, 107, 0.38)',
      };
    case 'obsidian-gold':
    case 'royal-gold':
      return {
        surface: 'linear-gradient(160deg, #191b1f 0%, #101216 55%, #07080a 100%)',
        innerFrame: 'rgba(234, 179, 8, 0.35)',
        outerBorder: '#eab308',
        redInk: '#f43f5e',
        blackInk: '#fef08a',
        goldHex: '#eab308',
        courtBg: 'rgba(234, 179, 8, 0.07)',
        isDarkFace: true,
        highlightEdge: 'inset 0 1px 0 rgba(254, 240, 138, 0.35)',
      };
    case 'cyber-neon':
      return {
        surface: 'linear-gradient(160deg, #1b1033 0%, #100821 55%, #070311 100%)',
        innerFrame: 'rgba(34, 211, 238, 0.35)',
        outerBorder: '#22d3ee',
        redInk: '#f43f5e',
        blackInk: '#67e8f9',
        goldHex: '#c084fc',
        courtBg: 'rgba(34, 211, 238, 0.08)',
        isDarkFace: true,
        highlightEdge: 'inset 0 1px 0 rgba(103, 232, 249, 0.38)',
      };
    case 'classic-bicycle':
      return {
        surface: 'linear-gradient(165deg, #ffffff 0%, #f8fafc 60%, #edf1f6 100%)',
        innerFrame: 'rgba(15, 23, 42, 0.14)',
        outerBorder: '#cbd5e1',
        redInk: '#dc2626',
        blackInk: '#0f172a',
        goldHex: '#b48a2c',
        courtBg: 'rgba(15, 23, 42, 0.035)',
        isDarkFace: false,
        highlightEdge: 'inset 0 1px 0 rgba(255, 255, 255, 0.95)',
      };
    case 'vintage-ivory':
    default:
      return {
        surface: 'linear-gradient(165deg, #fdfbf6 0%, #f7f1e3 58%, #ece1cb 100%)',
        innerFrame: 'rgba(154, 117, 46, 0.34)',
        outerBorder: '#cbb78f',
        redInk: '#b91c1c',
        blackInk: '#18181b',
        goldHex: '#a17a26',
        courtBg: 'rgba(161, 122, 38, 0.065)',
        isDarkFace: false,
        highlightEdge: 'inset 0 1px 0 rgba(255, 255, 255, 0.9)',
      };
  }
}

function getSuitInk(
  suit: 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS',
  pal: DeckPalette,
  fourColorSuits: boolean
): string {
  if (fourColorSuits) {
    if (suit === 'HEARTS') return pal.redInk;
    if (suit === 'DIAMONDS') return pal.isDarkFace ? '#60a5fa' : '#1d4ed8';
    if (suit === 'CLUBS') return pal.isDarkFace ? '#34d399' : '#15803d';
    return pal.blackInk;
  }
  return suit === 'HEARTS' || suit === 'DIAMONDS' ? pal.redInk : pal.blackInk;
}

// Precision-cut Vector Suits
export const OrnateSuitSvg: React.FC<{
  suit: 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';
  deckStyle: CardDeckStyle;
  className?: string;
  fourColorSuits?: boolean;
}> = ({ suit, deckStyle, className = 'w-6 h-6', fourColorSuits = false }) => {
  const pal = getDeckPalette(deckStyle);
  const fill = getSuitInk(suit, pal, fourColorSuits);
  const accentStroke = pal.isDarkFace ? pal.goldHex : 'none';
  const strokeW = pal.isDarkFace ? '0.6' : '0';

  if (suit === 'SPADES') {
    return (
      <svg viewBox="0 0 32 36" className={className} aria-hidden="true">
        <path
          d="M16 2.5C16 2.5 27.5 13.5 27.5 21.5C27.5 26 24 29 19.5 29C17.2 29 15.6 27.8 14.8 26.4C15.1 29.4 16.5 32.2 19.5 34H12.5C15.5 32.2 16.9 29.4 17.2 26.4C16.4 27.8 14.8 29 12.5 29C8 29 4.5 26 4.5 21.5C4.5 13.5 16 2.5 16 2.5Z"
          fill={fill}
          stroke={accentStroke}
          strokeWidth={strokeW}
        />
      </svg>
    );
  }
  if (suit === 'HEARTS') {
    return (
      <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
        <path
          d="M16 28.5C16 28.5 4 19 4 10.5C4 6 7.5 3 11.5 3C13.9 3 15.8 4.2 16.5 5.8C17.2 4.2 19.1 3 21.5 3C25.5 3 29 6 29 10.5C29 19 16 28.5 16 28.5Z"
          fill={fill}
          stroke={accentStroke}
          strokeWidth={strokeW}
        />
      </svg>
    );
  }
  if (suit === 'DIAMONDS') {
    return (
      <svg viewBox="0 0 32 36" className={className} aria-hidden="true">
        <path
          d="M16 2.5L28.5 18L16 33.5L3.5 18Z"
          fill={fill}
          stroke={accentStroke}
          strokeWidth={strokeW}
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 36" className={className} aria-hidden="true">
      <path
        d="M16 3.5C12.7 3.5 10 6.2 10 9.5C10 11.1 10.6 12.5 11.6 13.5C10.9 13.2 10.1 13 9.2 13C5.8 13 3.1 15.7 3.1 19.1C3.1 22.5 5.8 25.2 9.2 25.2C11.6 25.2 13.6 23.9 14.6 22C14.7 26 13.4 30.8 11.2 33.5H20.8C18.6 30.8 17.3 26 17.4 22C18.4 23.9 20.4 25.2 22.8 25.2C26.2 25.2 28.9 22.5 28.9 19.1C28.9 15.7 26.2 13 22.8 13C21.9 13 21.1 13.2 20.4 13.5C21.4 12.5 22 11.1 22 9.5C22 6.2 19.3 3.5 16 3.5Z"
        fill={fill}
        stroke={accentStroke}
        strokeWidth={strokeW}
      />
    </svg>
  );
};

export const StyledSuitSvg: React.FC<{
  suit: 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';
  styleVariant?: 'classic' | 'ornate' | 'art-deco' | 'minimal' | 'crowned';
  deckStyle: CardDeckStyle;
  className?: string;
  fourColorSuits?: boolean;
}> = ({ suit, styleVariant = 'classic', deckStyle, className = 'w-6 h-6', fourColorSuits = false }) => {
  const pal = getDeckPalette(deckStyle);
  const fill = getSuitInk(suit, pal, fourColorSuits);
  const gold = pal.goldHex;

  // ----------------- SPADES -----------------
  if (suit === 'SPADES') {
    if (styleVariant === 'ornate') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <path
            d="M18 2.5C18 2.5 31 14 31 23C31 28 27 32 21.5 32C18.8 32 16.5 30.5 15.2 28.5C15.8 32 17.5 35 21 37H15H9C12.5 35 14.2 32 14.8 28.5C13.5 30.5 11.2 32 8.5 32C3 32 -1 28 -1 23C-1 14 18 2.5 18 2.5Z"
            fill={fill}
            stroke={gold}
            strokeWidth="0.8"
          />
          <path
            d="M18 10C18 10 24 16 24 21C24 23.5 22 25.5 19.5 25.5C17.5 25.5 16.5 24 18 20"
            fill="none"
            stroke="#f5d77f"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <path
            d="M18 10C18 10 12 16 12 21C12 23.5 14 25.5 16.5 25.5C18.5 25.5 19.5 24 18 20"
            fill="none"
            stroke="#f5d77f"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <circle cx="18" cy="22" r="1.8" fill={gold} />
        </svg>
      );
    }
    if (styleVariant === 'crowned') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Royal Crown Headpiece */}
          <path
            d="M11 9 L13 2 L18 6 L23 2 L25 9 Z"
            fill="#d4af37"
            stroke="#fef08a"
            strokeWidth="0.6"
          />
          <circle cx="13" cy="2" r="1.2" fill="#ef4444" />
          <circle cx="18" cy="5.5" r="1.5" fill="#38bdf8" />
          <circle cx="23" cy="2" r="1.2" fill="#ef4444" />
          <path
            d="M18 7.5C18 7.5 30 17 30 24.5C30 29 26.5 32 22 32C19.5 32 17.5 30.5 16.5 28.5C17 32 18.5 35 22 37H14C17.5 35 19 32 19.5 28.5C18.5 30.5 16.5 32 14 32C9.5 32 6 29 6 24.5C6 17 18 7.5 18 7.5Z"
            fill={fill}
            stroke="#d4af37"
            strokeWidth="0.9"
          />
          <path d="M18 15 L18 27" stroke="#d4af37" strokeWidth="0.8" strokeDasharray="1.5 1.5" />
        </svg>
      );
    }
    if (styleVariant === 'art-deco') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <polygon points="18,3 32,18 24,31 18,27 12,31 4,18" fill={fill} stroke={gold} strokeWidth="1" />
          <polygon points="18,10 26,19 18,24 10,19" fill="none" stroke="#fef08a" strokeWidth="0.8" />
          <line x1="18" y1="24" x2="18" y2="37" stroke={gold} strokeWidth="2.5" />
          <line x1="12" y1="37" x2="24" y2="37" stroke={gold} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (styleVariant === 'minimal') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <path
            d="M18 4C18 4 29 14.5 29 23C29 27.5 25.5 31 21 31C18.5 31 16.8 29.8 15.8 28C16.2 31.5 17.8 34.5 21 36H15H9C12.2 34.5 13.8 31.5 14.2 28C13.2 29.8 11.5 31 9 31C4.5 31 1 27.5 1 23C1 14.5 18 4 18 4Z"
            fill="none"
            stroke={fill}
            strokeWidth="1.8"
          />
        </svg>
      );
    }
  }

  // ----------------- CLUBS -----------------
  if (suit === 'CLUBS') {
    if (styleVariant === 'ornate') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Victorian Engraved Filigree Club */}
          <path
            d="M18 3.5C14.7 3.5 12 6.2 12 9.5C12 11.3 12.8 12.9 14 14C12.8 13.4 11.5 13 10 13C6.7 13 4 15.7 4 19C4 22.3 6.7 25 10 25C12.2 25 14.2 23.8 15.2 22C15.3 26 14 30.5 12 33.5H24C22 30.5 20.7 26 20.8 22C21.8 23.8 23.8 25 26 25C29.3 25 32 22.3 32 19C32 15.7 29.3 13 26 13C24.5 13 23.2 13.4 22 14C23.2 12.9 24 11.3 24 9.5C24 6.2 21.3 3.5 18 3.5Z"
            fill={fill}
            stroke={gold}
            strokeWidth="0.8"
          />
          {/* Inner concentric gold rings */}
          <circle cx="18" cy="9.5" r="3.2" fill="none" stroke="#f5d77f" strokeWidth="0.8" strokeDasharray="1.2 1.2" />
          <circle cx="10" cy="19" r="3" fill="none" stroke="#f5d77f" strokeWidth="0.8" strokeDasharray="1.2 1.2" />
          <circle cx="26" cy="19" r="3" fill="none" stroke="#f5d77f" strokeWidth="0.8" strokeDasharray="1.2 1.2" />
          <circle cx="18" cy="18" r="1.6" fill={gold} />
          {/* Base filigree notch */}
          <path d="M15 36 Q18 33 21 36" stroke={gold} strokeWidth="1" fill="none" />
        </svg>
      );
    }
    if (styleVariant === 'crowned') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Royal Crown on Top Lobe */}
          <path
            d="M12 7 L14 1.5 L18 5 L22 1.5 L24 7 Z"
            fill="#d4af37"
            stroke="#fef08a"
            strokeWidth="0.6"
          />
          <circle cx="14" cy="1.5" r="1" fill="#ef4444" />
          <circle cx="18" cy="4.5" r="1.3" fill="#38bdf8" />
          <circle cx="22" cy="1.5" r="1" fill="#ef4444" />
          {/* Crowned Trefoil Body */}
          <path
            d="M18 5.5C15 5.5 12.5 8 12.5 11C12.5 12.5 13.1 13.8 14.1 14.8C12.8 14.3 11.5 14 10 14C6.7 14 4 16.7 4 20C4 23.3 6.7 26 10 26C12.2 26 14.2 24.8 15.2 23C15.3 27 14 31.5 12 34.5H24C22 31.5 20.7 27 20.8 23C21.8 24.8 23.8 26 26 26C29.3 26 32 23.3 32 20C32 16.7 29.3 14 26 14C24.5 14 23.2 14.3 21.9 14.8C22.9 13.8 23.5 12.5 23.5 11C23.5 8 21 5.5 18 5.5Z"
            fill={fill}
            stroke="#d4af37"
            strokeWidth="0.8"
          />
          <circle cx="18" cy="19" r="2.2" fill="#d4af37" />
          <circle cx="18" cy="19" r="1" fill="#ef4444" />
        </svg>
      );
    }
    if (styleVariant === 'art-deco') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Art Deco Faceted Trefoil */}
          <polygon points="18,3 23,9 18,15 13,9" fill={fill} stroke={gold} strokeWidth="1" />
          <polygon points="8,13 14,19 8,25 2,19" fill={fill} stroke={gold} strokeWidth="1" />
          <polygon points="28,13 34,19 28,25 22,19" fill={fill} stroke={gold} strokeWidth="1" />
          <polygon points="18,15 22,20 18,25 14,20" fill={gold} fillOpacity="0.8" />
          <polygon points="18,23 23,37 13,37" fill={fill} stroke={gold} strokeWidth="1" />
          <line x1="10" y1="37" x2="26" y2="37" stroke={gold} strokeWidth="2" strokeLinecap="round" />
        </svg>
      );
    }
    if (styleVariant === 'minimal') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <circle cx="18" cy="10" r="5.5" fill="none" stroke={fill} strokeWidth="1.8" />
          <circle cx="11" cy="20" r="5.5" fill="none" stroke={fill} strokeWidth="1.8" />
          <circle cx="25" cy="20" r="5.5" fill="none" stroke={fill} strokeWidth="1.8" />
          <path d="M18 20 L18 35 M13 35 L23 35" stroke={fill} strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    }
  }

  // ----------------- HEARTS -----------------
  if (suit === 'HEARTS') {
    if (styleVariant === 'ornate') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Victorian Engraved Heart */}
          <path
            d="M18 33C18 33 4 23 4 13C4 7.5 8.2 4 13 4C15.8 4 17.2 5.5 18 7C18.8 5.5 20.2 4 23 4C27.8 4 32 7.5 32 13C32 23 18 33 18 33Z"
            fill={fill}
            stroke={gold}
            strokeWidth="0.8"
          />
          {/* Inner Botanical Vines */}
          <path
            d="M18 12C18 12 24 16 24 20C24 22 22.5 23.5 20.5 23.5C19 23.5 18 22.5 18 20"
            fill="none"
            stroke="#f5d77f"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <path
            d="M18 12C18 12 12 16 12 20C12 22 13.5 23.5 15.5 23.5C17 23.5 18 22.5 18 20"
            fill="none"
            stroke="#f5d77f"
            strokeWidth="0.8"
            strokeLinecap="round"
          />
          <circle cx="18" cy="24" r="1.5" fill={gold} />
        </svg>
      );
    }
    if (styleVariant === 'crowned') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Royal Crown Headpiece */}
          <path
            d="M12 9 L14 2 L18 6 L22 2 L24 9 Z"
            fill="#d4af37"
            stroke="#fef08a"
            strokeWidth="0.6"
          />
          <circle cx="14" cy="2" r="1.2" fill="#ef4444" />
          <circle cx="18" cy="5.5" r="1.5" fill="#38bdf8" />
          <circle cx="22" cy="2" r="1.2" fill="#ef4444" />
          {/* Crowned Sacred Heart */}
          <path
            d="M18 35C18 35 5 25 5 15C5 9.5 9 6.5 13.5 6.5C16 6.5 17.3 7.8 18 9.2C18.7 7.8 20 6.5 22.5 6.5C27 6.5 31 9.5 31 15C31 25 18 35 18 35Z"
            fill={fill}
            stroke="#d4af37"
            strokeWidth="0.8"
          />
          <circle cx="18" cy="20" r="2.5" fill="#d4af37" />
          <polygon points="18,16 20,20 18,24 16,20" fill="#fef08a" />
        </svg>
      );
    }
    if (styleVariant === 'art-deco') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <polygon points="18,34 4,20 4,11 11,5 18,12 25,5 32,11 32,20" fill={fill} stroke={gold} strokeWidth="1" />
          <polygon points="18,26 9,18 9,12 13,8 18,13 23,8 27,12 27,18" fill="none" stroke="#fef08a" strokeWidth="0.8" />
          <line x1="18" y1="13" x2="18" y2="30" stroke={gold} strokeWidth="1" strokeDasharray="1.5 1.5" />
        </svg>
      );
    }
    if (styleVariant === 'minimal') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <path
            d="M18 32C18 32 5 22 5 12.5C5 7.5 9 4.5 13.5 4.5C16.2 4.5 17.4 6 18 7.5C18.6 6 19.8 4.5 22.5 4.5C27 4.5 31 7.5 31 12.5C31 22 18 32 18 32Z"
            fill="none"
            stroke={fill}
            strokeWidth="1.8"
          />
        </svg>
      );
    }
  }

  // ----------------- DIAMONDS -----------------
  if (suit === 'DIAMONDS') {
    if (styleVariant === 'ornate') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Victorian Guilloché Diamond */}
          <path
            d="M18 3 L32 20 L18 37 L4 20 Z"
            fill={fill}
            stroke={gold}
            strokeWidth="0.8"
          />
          {/* Inner Concave Guilloché Arcs */}
          <path
            d="M18 9 L27 20 L18 31 L9 20 Z"
            fill="none"
            stroke="#fef08a"
            strokeWidth="0.8"
          />
          <path
            d="M18 15 L22 20 L18 25 L14 20 Z"
            fill={gold}
            fillOpacity="0.8"
          />
          <circle cx="18" cy="20" r="1.5" fill="#ffffff" />
        </svg>
      );
    }
    if (styleVariant === 'crowned') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Royal Crown Headpiece */}
          <path
            d="M12 9 L14 2 L18 6 L22 2 L24 9 Z"
            fill="#d4af37"
            stroke="#fef08a"
            strokeWidth="0.6"
          />
          <circle cx="14" cy="2" r="1.2" fill="#ef4444" />
          <circle cx="18" cy="5.5" r="1.5" fill="#38bdf8" />
          <circle cx="22" cy="2" r="1.2" fill="#ef4444" />
          {/* Crowned Royal Diamond Body */}
          <path
            d="M18 8 L31 22 L18 36 L5 22 Z"
            fill={fill}
            stroke="#d4af37"
            strokeWidth="0.8"
          />
          <polygon points="18,14 25,22 18,30 11,22" fill="none" stroke="#fef08a" strokeWidth="0.7" />
          <circle cx="18" cy="22" r="2" fill="#d4af37" />
        </svg>
      );
    }
    if (styleVariant === 'art-deco') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          {/* Emerald Step-Cut Art Deco Diamond */}
          <polygon points="18,2 30,12 30,26 18,36 6,26 6,12" fill={fill} stroke={gold} strokeWidth="1" />
          <polygon points="18,8 25,14 25,24 18,30 11,24 11,14" fill="none" stroke="#fef08a" strokeWidth="0.8" />
          <polygon points="18,14 22,19 18,24 14,19" fill={gold} fillOpacity="0.85" />
        </svg>
      );
    }
    if (styleVariant === 'minimal') {
      return (
        <svg viewBox="0 0 36 40" className={className} aria-hidden="true">
          <polygon points="18,4 30,20 18,36 6,20" fill="none" stroke={fill} strokeWidth="1.8" />
          <polygon points="18,12 24,20 18,28 12,20" fill="none" stroke={fill} strokeWidth="0.8" opacity="0.6" />
        </svg>
      );
    }
  }

  return <OrnateSuitSvg suit={suit} deckStyle={deckStyle} className={className} fourColorSuits={fourColorSuits} />;
};

// Court Artwork supporting all 5 Style Variants for Kings, Queens, and Jacks
export const HeraldicCourtSvg: React.FC<{
  rank: 'J' | 'Q' | 'K';
  suit: 'SPADES' | 'HEARTS' | 'DIAMONDS' | 'CLUBS';
  deckStyle: CardDeckStyle;
  courtArtStyle?: 'vintage-illustrated' | 'minimal-vector';
  styleVariant?: 'classic' | 'ornate' | 'art-deco' | 'minimal' | 'crowned';
  fourColorSuits?: boolean;
}> = ({ rank, suit, deckStyle, courtArtStyle = 'vintage-illustrated', styleVariant, fourColorSuits = false }) => {
  const pal = getDeckPalette(deckStyle);
  const primary = getSuitInk(suit, pal, fourColorSuits);
  const gold = pal.goldHex;
  const isRed = suit === 'HEARTS' || suit === 'DIAMONDS';
  const secondary = pal.isDarkFace ? '#f8fafc' : isRed ? '#7f1d1d' : '#1e3a8a';
  const effectiveVariant = styleVariant || (courtArtStyle === 'minimal-vector' ? 'minimal' : 'classic');

  // ================= 1. MINIMALIST VECTOR STYLE =================
  if (effectiveVariant === 'minimal') {
    return (
      <svg viewBox="0 0 100 140" className="w-full h-full" aria-hidden="true">
        <rect
          x="5"
          y="5"
          width="90"
          height="130"
          rx="5"
          fill={pal.courtBg}
          stroke={gold}
          strokeWidth="1.2"
          strokeOpacity="0.6"
        />
        {/* Architectural inner diamond */}
        <path
          d="M50 18 L82 70 L50 122 L18 70 Z"
          fill="none"
          stroke={gold}
          strokeWidth="1"
          strokeOpacity="0.45"
        />
        {rank === 'K' && (
          <path
            d="M34 45 L38 30 L45 37 L50 24 L55 37 L62 30 L66 45 Z"
            fill={gold}
            fillOpacity="0.88"
          />
        )}
        {rank === 'Q' && (
          <path
            d="M36 45 L41 32 L50 26 L59 32 L64 45 Z"
            fill="none"
            stroke={gold}
            strokeWidth="2.2"
          />
        )}
        {rank === 'J' && (
          <path
            d="M40 30 H60 V41 C60 48 50 53 50 53 C50 53 40 48 40 41 Z"
            fill={primary}
            fillOpacity="0.22"
            stroke={gold}
            strokeWidth="1.8"
          />
        )}
        {/* Minimal Center Medallion */}
        <circle cx="50" cy="70" r="18" fill={pal.isDarkFace ? '#0c0f16' : '#ffffff'} stroke={primary} strokeWidth="1.4" strokeOpacity="0.7" />
        <text
          x="50"
          y="77"
          textAnchor="middle"
          fontSize="21"
          fontWeight="800"
          fill={primary}
          style={{ fontFamily: 'serif' }}
        >
          {rank}
        </text>
        <g transform="translate(100, 140) rotate(180)">
          {rank === 'K' && (
            <path d="M38 40 L41 30 L46 35 L50 26 L54 35 L59 30 L62 40 Z" fill={gold} fillOpacity="0.55" />
          )}
          {rank === 'Q' && (
            <circle cx="50" cy="34" r="5" fill="none" stroke={gold} strokeWidth="1.5" opacity="0.65" />
          )}
          {rank === 'J' && (
            <polygon points="50,27 56,35 50,43 44,35" fill={gold} fillOpacity="0.55" />
          )}
        </g>
      </svg>
    );
  }

  // ================= 2. ROYAL CROWNED IMPERIAL SOVEREIGN STYLE =================
  if (effectiveVariant === 'crowned') {
    const renderImperialHalf = (isFlipped: boolean) => (
      <g transform={isFlipped ? 'translate(100, 140) rotate(180)' : undefined}>
        {/* Grand Ermine Royal Mantle */}
        <path
          d="M18 68 C22 42 34 36 50 36 C66 36 78 42 82 68 Z"
          fill={isRed ? '#991b1b' : '#1e3a8a'}
          fillOpacity={pal.isDarkFace ? 0.35 : 0.22}
          stroke={gold}
          strokeWidth="1.4"
        />
        {/* Ermine Collar Fur Border */}
        <path
          d="M26 68 C30 52 38 46 50 46 C62 46 70 52 74 68"
          fill="none"
          stroke="#fef08a"
          strokeWidth="2.5"
          strokeDasharray="3 2"
        />

        {/* ---------------- KING: IMPERIAL EMPEROR ---------------- */}
        {rank === 'K' && (
          <>
            {/* Grand 3D Imperial Gold Crown with Cross Pattée */}
            <path
              d="M30 32 L33 16 L42 24 L50 11 L58 24 L67 16 L70 32 Z"
              fill={gold}
              stroke="#fef08a"
              strokeWidth="1.2"
            />
            <rect x="29" y="32" width="42" height="4.5" rx="1.5" fill="#f59e0b" stroke="#fef08a" strokeWidth="0.8" />
            {/* Crown Jewels (Ruby & Sapphire Cabochons) */}
            <circle cx="35" cy="34.2" r="1.3" fill="#ef4444" />
            <circle cx="43" cy="34.2" r="1.3" fill="#38bdf8" />
            <circle cx="50" cy="34.2" r="1.6" fill="#ef4444" />
            <circle cx="57" cy="34.2" r="1.3" fill="#38bdf8" />
            <circle cx="65" cy="34.2" r="1.3" fill="#ef4444" />
            {/* Imperial Cross Finial on Crown Peak */}
            <path d="M50 7 L50 12 M47.5 9.5 L52.5 9.5" stroke="#fef08a" strokeWidth="1.3" strokeLinecap="round" />

            {/* King Bearded Monarch Face */}
            <circle cx="50" cy="42" r="7" fill={pal.isDarkFace ? '#27272a' : '#fef3c7'} stroke={gold} strokeWidth="0.9" />
            {/* Crowned Mustache & Beard */}
            <path d="M46 44 Q50 48 54 44 L50 51 Z" fill={gold} />

            {/* Left Hand: Sovereign's Imperial Orb */}
            <circle cx="28" cy="56" r="5" fill="#eab308" stroke="#fef08a" strokeWidth="1" />
            <path d="M28 49 L28 53 M26 51 L30 51" stroke="#fef08a" strokeWidth="1" />
            {/* Right Hand: Golden Jeweled Scepter */}
            <line x1="72" y1="18" x2="72" y2="66" stroke={gold} strokeWidth="2.2" />
            <path d="M68 18 L72 13 L76 18 L72 23 Z" fill="#ef4444" stroke="#fef08a" strokeWidth="0.8" />
          </>
        )}

        {/* ---------------- QUEEN: IMPERIAL EMPRESS ---------------- */}
        {rank === 'Q' && (
          <>
            {/* Empress Tiara & Sun Halo */}
            <circle cx="50" cy="27" r="15" fill="none" stroke={gold} strokeWidth="0.8" strokeDasharray="2 3" />
            <path
              d="M33 33 L37 18 L44 26 L50 13 L56 26 L63 18 L67 33 Z"
              fill={gold}
              stroke="#fef08a"
              strokeWidth="1.1"
            />
            {/* Tiara Pearl Droplets */}
            <circle cx="50" cy="11.5" r="2.2" fill="#38bdf8" stroke="#ffffff" strokeWidth="0.6" />
            <circle cx="37" cy="16.5" r="1.6" fill="#ef4444" />
            <circle cx="63" cy="16.5" r="1.6" fill="#ef4444" />
            {/* Queen Face & Coiffure */}
            <circle cx="50" cy="41" r="6.5" fill={pal.isDarkFace ? '#27272a' : '#fef3c7'} stroke={gold} strokeWidth="0.9" />
            {/* Pearl Necklace */}
            <path d="M45 47 Q50 50 55 47" stroke="#ffffff" strokeWidth="1.2" strokeDasharray="1.5 1.5" fill="none" />
            {/* Queen Star Scepter */}
            <line x1="28" y1="44" x2="28" y2="68" stroke={gold} strokeWidth="1.8" />
            <polygon points="28,37 30,42 35,42 31,45 33,50 28,47 23,50 25,45 21,42 26,42" fill={gold} stroke="#fef08a" strokeWidth="0.6" />
          </>
        )}

        {/* ---------------- JACK: IMPERIAL CROWNED KNIGHT ---------------- */}
        {rank === 'J' && (
          <>
            {/* Crowned Knight Helm with Royal Plume */}
            <path
              d="M36 34 C36 21 44 15 50 15 C56 15 64 21 64 34 Z"
              fill={gold}
              stroke="#fef08a"
              strokeWidth="1.2"
            />
            <path d="M50 15 C55 8 66 8 70 14" fill="none" stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" />
            <rect x="42" y="27" width="16" height="3" rx="1" fill="#18181b" />
            {/* Imperial Double-Bladed Battle-Axe */}
            <line x1="74" y1="14" x2="74" y2="68" stroke={gold} strokeWidth="2.4" />
            <path d="M74 18 Q86 23 74 32 Q62 23 74 18 Z" fill={primary} stroke={gold} strokeWidth="1" />
            {/* Crowned Shield */}
            <path
              d="M40 45 H60 V56 C60 63 50 67 50 67 C50 67 40 63 40 56 Z"
              fill={gold}
              fillOpacity="0.4"
              stroke={gold}
              strokeWidth="1.4"
            />
            <circle cx="50" cy="55" r="2.5" fill={primary} />
          </>
        )}

        {/* Central Emperor Medallion */}
        <circle cx="50" cy="52" r="6" fill={pal.isDarkFace ? '#0a0d14' : '#ffffff'} stroke={gold} strokeWidth="1.4" />
        <circle cx="50" cy="52" r="2.5" fill={primary} />
      </g>
    );

    return (
      <svg viewBox="0 0 100 140" className="w-full h-full" aria-hidden="true">
        <rect x="4" y="4" width="92" height="132" rx="5" fill={pal.courtBg} stroke={gold} strokeWidth="1.4" />
        <rect x="7" y="7" width="86" height="126" rx="3" fill="none" stroke="#fef08a" strokeWidth="0.7" strokeDasharray="3 2" />
        {/* Crown Arch Ribbons */}
        <path d="M12 70 L88 70" stroke={gold} strokeWidth="1.2" />
        <circle cx="50" cy="70" r="4.5" fill={gold} />
        <circle cx="50" cy="70" r="2" fill="#ef4444" />
        {renderImperialHalf(false)}
        {renderImperialHalf(true)}
      </svg>
    );
  }

  // ================= 3. ART DECO GEOMETRIC STYLE =================
  if (effectiveVariant === 'art-deco') {
    const renderDecoHalf = (isFlipped: boolean) => (
      <g transform={isFlipped ? 'translate(100, 140) rotate(180)' : undefined}>
        {/* Sunburst Ray Lattice */}
        <path d="M50 15 L20 70 M50 15 L32 70 M50 15 L68 70 M50 15 L80 70" stroke={gold} strokeWidth="0.6" strokeOpacity="0.4" />

        {/* Stepped Art Deco Mantle */}
        <polygon
          points="20,68 32,44 50,38 68,44 80,68 72,68 64,50 50,45 36,50 28,68"
          fill={gold}
          fillOpacity="0.35"
          stroke={gold}
          strokeWidth="1.2"
        />

        {/* King Art Deco */}
        {rank === 'K' && (
          <>
            <polygon points="32,34 36,16 43,26 50,12 57,26 64,16 68,34" fill={gold} stroke="#fef08a" strokeWidth="1" />
            <polygon points="42,35 50,22 58,35" fill={primary} />
            <polygon points="45,40 55,40 50,50" fill={gold} />
            {/* Geometric Sword */}
            <line x1="74" y1="16" x2="74" y2="66" stroke={gold} strokeWidth="2.4" />
            <polygon points="68,48 80,48 74,43" fill="#fef08a" />
          </>
        )}

        {/* Queen Art Deco */}
        {rank === 'Q' && (
          <>
            <polygon points="34,34 38,19 45,27 50,14 55,27 62,19 66,34" fill={gold} stroke="#fef08a" strokeWidth="1" />
            <circle cx="50" cy="27" r="9" fill="none" stroke="#fef08a" strokeWidth="1" />
            {/* Prism Scepter */}
            <line x1="26" y1="38" x2="26" y2="66" stroke={gold} strokeWidth="2" />
            <polygon points="26,30 31,38 26,46 21,38" fill={primary} stroke={gold} strokeWidth="0.8" />
          </>
        )}

        {/* Jack Art Deco */}
        {rank === 'J' && (
          <>
            <polygon points="38,34 44,18 50,14 56,18 62,34" fill={gold} stroke="#fef08a" strokeWidth="1" />
            <line x1="50" y1="14" x2="68" y2="8" stroke="#ef4444" strokeWidth="2.5" />
            {/* Angular Halberd */}
            <line x1="74" y1="12" x2="74" y2="66" stroke={gold} strokeWidth="2" />
            <polygon points="74,14 84,22 74,30" fill={primary} stroke={gold} strokeWidth="1" />
          </>
        )}

        <polygon points="50,46 56,53 50,60 44,53" fill={primary} stroke={gold} strokeWidth="1.2" />
      </g>
    );

    return (
      <svg viewBox="0 0 100 140" className="w-full h-full" aria-hidden="true">
        <rect x="4" y="4" width="92" height="132" rx="2" fill={pal.courtBg} stroke={gold} strokeWidth="1.4" />
        <line x1="8" y1="70" x2="92" y2="70" stroke={gold} strokeWidth="1.2" />
        <polygon points="50,65 55,70 50,75 45,70" fill={gold} />
        {renderDecoHalf(false)}
        {renderDecoHalf(true)}
      </svg>
    );
  }

  // ================= 4. ORNATE / VICTORIAN ENGRAVED FILIGREE STYLE =================
  if (effectiveVariant === 'ornate') {
    const renderOrnateHalf = (isFlipped: boolean) => (
      <g transform={isFlipped ? 'translate(100, 140) rotate(180)' : undefined}>
        {/* Damask Tapestry Robes */}
        <path
          d="M20 68 C24 45 35 38 50 38 C65 38 76 45 80 68 Z"
          fill={secondary}
          fillOpacity={pal.isDarkFace ? 0.35 : 0.18}
          stroke={gold}
          strokeWidth="1.3"
        />
        {/* Gold Brocade Lattice */}
        <path d="M30 68 L60 42 M40 68 L68 46 M32 44 L62 68 M40 40 L70 66" stroke={gold} strokeWidth="0.7" strokeOpacity="0.5" />

        {/* King Victorian */}
        {rank === 'K' && (
          <>
            <path
              d="M31 34 L33 18 L42 25 L50 13 L58 25 L67 18 L69 34 Z"
              fill={gold}
              stroke={primary}
              strokeWidth="1.1"
            />
            <rect x="30" y="34" width="40" height="4" rx="1" fill={gold} />
            <circle cx="50" cy="11" r="2.5" fill={primary} />
            <circle cx="33" cy="16" r="2" fill={primary} />
            <circle cx="67" cy="16" r="2" fill={primary} />
            {/* Broadsword */}
            <line x1="72" y1="20" x2="72" y2="64" stroke={gold} strokeWidth="2.2" />
            <line x1="65" y1="52" x2="79" y2="52" stroke={gold} strokeWidth="2.2" />
            <circle cx="72" cy="65" r="2.2" fill={primary} />
          </>
        )}

        {/* Queen Victorian */}
        {rank === 'Q' && (
          <>
            <circle cx="50" cy="26" r="14" fill="none" stroke={gold} strokeWidth="1" strokeDasharray="2 2" />
            <path
              d="M34 34 L38 20 L44 26 L50 14 L56 26 L62 20 L66 34 Z"
              fill={gold}
              stroke={primary}
              strokeWidth="1"
            />
            <circle cx="50" cy="13" r="2.2" fill={primary} />
            {/* Tudor Rose Scepter */}
            <circle cx="28" cy="47" r="5.5" fill={primary} stroke={gold} strokeWidth="0.8" />
            <circle cx="28" cy="47" r="2.5" fill={gold} />
            <line x1="28" y1="53" x2="28" y2="67" stroke={gold} strokeWidth="1.8" />
          </>
        )}

        {/* Jack Victorian */}
        {rank === 'J' && (
          <>
            <path
              d="M35 34 C37 21 43 16 50 16 C57 16 63 21 65 34 Z"
              fill={primary}
              stroke={gold}
              strokeWidth="1.3"
            />
            <path d="M50 16 C55 10 65 10 68 15" fill="none" stroke={gold} strokeWidth="2.2" strokeLinecap="round" />
            <line x1="74" y1="16" x2="74" y2="66" stroke={gold} strokeWidth="2" />
            <path d="M74 18 Q84 21 74 29 Z" fill={primary} stroke={gold} strokeWidth="0.8" />
            <polygon points="50,44 56,53 50,62 44,53" fill={gold} fillOpacity="0.4" stroke={gold} strokeWidth="1.2" />
          </>
        )}

        <circle cx="50" cy="52" r="6" fill={pal.isDarkFace ? '#0b0e14' : '#ffffff'} stroke={gold} strokeWidth="1.3" />
        <circle cx="50" cy="52" r="2.3" fill={primary} />
      </g>
    );

    return (
      <svg viewBox="0 0 100 140" className="w-full h-full" aria-hidden="true">
        <rect x="4" y="4" width="92" height="132" rx="4" fill={pal.courtBg} stroke={gold} strokeWidth="1.2" />
        <rect x="7" y="7" width="86" height="126" rx="2" fill="none" stroke={primary} strokeWidth="0.7" strokeOpacity="0.35" />
        <line x1="10" y1="70" x2="90" y2="70" stroke={gold} strokeWidth="1" strokeOpacity="0.6" />
        {renderOrnateHalf(false)}
        {renderOrnateHalf(true)}
      </svg>
    );
  }

  // ================= 5. CLASSIC / CASINO HERITAGE STYLE =================
  const renderClassicHalf = (isFlipped: boolean) => (
    <g transform={isFlipped ? 'translate(100, 140) rotate(180)' : undefined}>
      {/* Heraldic Mantle */}
      <path
        d="M22 68 C26 48 36 40 50 40 C64 40 74 48 78 68 Z"
        fill={secondary}
        fillOpacity={pal.isDarkFace ? 0.28 : 0.14}
        stroke={gold}
        strokeWidth="1.2"
      />
      <path d="M30 68 L64 44" stroke={primary} strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />

      {rank === 'K' && (
        <>
          <path
            d="M32 34 L34 19 L42 26 L50 14 L58 26 L66 19 L68 34 Z"
            fill={gold}
            stroke={primary}
            strokeWidth="1.1"
          />
          <rect x="31" y="34" width="38" height="4" rx="1.5" fill={gold} />
          <circle cx="50" cy="12" r="2.5" fill={primary} />
          <circle cx="34" cy="17" r="1.8" fill={primary} />
          <circle cx="66" cy="17" r="1.8" fill={primary} />
          <line x1="72" y1="22" x2="72" y2="62" stroke={gold} strokeWidth="2" />
          <line x1="66" y1="53" x2="78" y2="53" stroke={gold} strokeWidth="2" />
        </>
      )}

      {rank === 'Q' && (
        <>
          <circle cx="50" cy="27" r="13" fill="none" stroke={gold} strokeWidth="1" strokeDasharray="2 2" />
          <path
            d="M35 34 L39 21 L45 27 L50 15 L55 27 L61 21 L65 34 Z"
            fill={gold}
            stroke={primary}
            strokeWidth="1"
          />
          <circle cx="50" cy="14" r="2.2" fill={primary} />
          <circle cx="28" cy="48" r="5" fill={primary} opacity="0.85" />
          <circle cx="28" cy="48" r="2.2" fill={gold} />
          <line x1="28" y1="53" x2="28" y2="66" stroke={gold} strokeWidth="1.6" />
        </>
      )}

      {rank === 'J' && (
        <>
          <path
            d="M36 33 C38 22 44 17 50 17 C56 17 62 22 64 33 Z"
            fill={primary}
            fillOpacity="0.85"
            stroke={gold}
            strokeWidth="1.2"
          />
          <path d="M50 17 C54 11 63 11 66 16" fill="none" stroke={gold} strokeWidth="1.8" strokeLinecap="round" />
          <path
            d="M41 44 H59 V54 C59 60 50 64 50 64 C50 64 41 60 41 54 Z"
            fill={gold}
            fillOpacity="0.25"
            stroke={gold}
            strokeWidth="1.3"
          />
          <line x1="73" y1="18" x2="73" y2="64" stroke={gold} strokeWidth="1.8" />
          <path d="M73 19 Q82 22 73 29 Z" fill={primary} />
        </>
      )}

      <circle cx="50" cy="52" r="6" fill={pal.isDarkFace ? '#0b0e14' : '#ffffff'} stroke={gold} strokeWidth="1.3" />
      <circle cx="50" cy="52" r="2.3" fill={primary} />
    </g>
  );

  return (
    <svg viewBox="0 0 100 140" className="w-full h-full" aria-hidden="true">
      <rect
        x="4"
        y="4"
        width="92"
        height="132"
        rx="4"
        fill={pal.courtBg}
        stroke={gold}
        strokeWidth="1.1"
        strokeOpacity="0.7"
      />
      <rect
        x="8"
        y="8"
        width="84"
        height="124"
        rx="2"
        fill="none"
        stroke={primary}
        strokeWidth="0.6"
        strokeOpacity="0.25"
      />
      <line x1="10" y1="70" x2="90" y2="70" stroke={gold} strokeWidth="0.8" strokeOpacity="0.45" />
      {renderClassicHalf(false)}
      {renderClassicHalf(true)}
    </svg>
  );
};

// Traditional Playing-Card Pip Coordinates (percentage x, y within pip zone + invert flag)
const PIP_LAYOUTS: Record<string, { x: number; y: number; flip?: boolean }[]> = {
  '2': [
    { x: 50, y: 16 },
    { x: 50, y: 84, flip: true },
  ],
  '3': [
    { x: 50, y: 15 },
    { x: 50, y: 50 },
    { x: 50, y: 85, flip: true },
  ],
  '4': [
    { x: 28, y: 16 },
    { x: 72, y: 16 },
    { x: 28, y: 84, flip: true },
    { x: 72, y: 84, flip: true },
  ],
  '5': [
    { x: 28, y: 16 },
    { x: 72, y: 16 },
    { x: 50, y: 50 },
    { x: 28, y: 84, flip: true },
    { x: 72, y: 84, flip: true },
  ],
  '6': [
    { x: 28, y: 16 },
    { x: 72, y: 16 },
    { x: 28, y: 50 },
    { x: 72, y: 50 },
    { x: 28, y: 84, flip: true },
    { x: 72, y: 84, flip: true },
  ],
  '7': [
    { x: 28, y: 15 },
    { x: 72, y: 15 },
    { x: 50, y: 33 },
    { x: 28, y: 50 },
    { x: 72, y: 50 },
    { x: 28, y: 85, flip: true },
    { x: 72, y: 85, flip: true },
  ],
  '8': [
    { x: 28, y: 15 },
    { x: 72, y: 15 },
    { x: 50, y: 32 },
    { x: 28, y: 50 },
    { x: 72, y: 50 },
    { x: 50, y: 68, flip: true },
    { x: 28, y: 85, flip: true },
    { x: 72, y: 85, flip: true },
  ],
  '9': [
    { x: 28, y: 14 },
    { x: 72, y: 14 },
    { x: 28, y: 38 },
    { x: 72, y: 38 },
    { x: 50, y: 50 },
    { x: 28, y: 62, flip: true },
    { x: 72, y: 62, flip: true },
    { x: 28, y: 86, flip: true },
    { x: 72, y: 86, flip: true },
  ],
  '10': [
    { x: 28, y: 14 },
    { x: 72, y: 14 },
    { x: 50, y: 26 },
    { x: 28, y: 38 },
    { x: 72, y: 38 },
    { x: 28, y: 62, flip: true },
    { x: 72, y: 62, flip: true },
    { x: 50, y: 74, flip: true },
    { x: 28, y: 86, flip: true },
    { x: 72, y: 86, flip: true },
  ],
};

// Razor-sharp Guilloche / Art-Deco SVG Card Back
const LuxuryCardBack: React.FC<{ backStyle: CardBackStyle }> = ({ backStyle }) => {
  const uid = React.useId().replace(/:/g, '');
  let bg = '#13213c';
  let frameBg = '#0b1529';
  let lineColor = '#e2c16b';
  let marginColor = '#f7f1e3';
  let accentDot = '#fbbf24';

  if (backStyle === 'noir-art-deco' || backStyle === 'obsidian-mandala') {
    bg = '#0c0e13';
    frameBg = '#12151d';
    lineColor = '#d4af37';
    marginColor = '#1c1f28';
    accentDot = '#f5d77f';
  } else if (backStyle === 'mughal-lattice') {
    bg = '#1b0f0a';
    frameBg = '#2c160d';
    lineColor = '#f5c451';
    marginColor = '#f5ebd6';
    accentDot = '#fbbf24';
  } else if (backStyle === 'imperial-ruby') {
    bg = '#4c0918';
    frameBg = '#2c040d';
    lineColor = '#f5d77f';
    marginColor = '#fbf6eb';
    accentDot = '#fde68a';
  } else if (backStyle === 'sapphire-baroque') {
    bg = '#0f2544';
    frameBg = '#08172e';
    lineColor = '#93c5fd';
    marginColor = '#f8fafc';
    accentDot = '#e2c16b';
  } else if (backStyle === 'cyber-holo') {
    bg = '#16092e';
    frameBg = '#0a0417';
    lineColor = '#22d3ee';
    marginColor = '#1f103d';
    accentDot = '#e879f9';
  } else if (backStyle === 'lattice-pattern') {
    bg = '#1a3869';
    frameBg = '#12294f';
    lineColor = '#ffffff';
    marginColor = '#ffffff';
    accentDot = '#cbd5e1';
  }

  return (
    <div
      className="w-full h-full p-[3px] sm:p-[4px] flex items-center justify-center relative overflow-hidden"
      style={{ background: marginColor }}
    >
      <div
        className="w-full h-full rounded-[4px] sm:rounded-[5px] relative overflow-hidden flex items-center justify-center border"
        style={{ background: bg, borderColor: lineColor }}
      >
        <svg viewBox="0 0 100 140" className="w-full h-full" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id={`pat-${uid}`} width="16" height="16" patternUnits="userSpaceOnUse">
              <path
                d="M8 0 L16 8 L8 16 L0 8 Z"
                fill="none"
                stroke={lineColor}
                strokeWidth="0.7"
                strokeOpacity="0.42"
              />
              <circle cx="8" cy="8" r="1.4" fill={lineColor} fillOpacity="0.45" />
            </pattern>
          </defs>
          <rect x="4" y="4" width="92" height="132" rx="3" fill={frameBg} stroke={lineColor} strokeWidth="1" />
          <rect x="8" y="8" width="84" height="124" rx="2" fill={`url(#pat-${uid})`} stroke={lineColor} strokeWidth="0.6" strokeOpacity="0.7" />
          {/* Center Diamond Rosette */}
          <path d="M50 38 L72 70 L50 102 L28 70 Z" fill={bg} stroke={lineColor} strokeWidth="1.4" />
          <path d="M50 46 L65 70 L50 94 L35 70 Z" fill="none" stroke={accentDot} strokeWidth="0.8" strokeOpacity="0.85" />
          <circle cx="50" cy="70" r="8" fill={frameBg} stroke={lineColor} strokeWidth="1.2" />
          <path d="M50 64 L55 70 L50 76 L45 70 Z" fill={accentDot} />
        </svg>
      </div>
    </div>
  );
};

export const CardView: React.FC<CardViewProps> = ({
  card,
  isFaceDown = false,
  isPlayable = false,
  isDimmed = false,
  isSelected = false,
  isTableCard = false,
  onClick,
  onDoubleClick,
  className = '',
  size = 'md',
  overrideDeckStyle,
  overrideBackStyle,
  overrideCornerRankSize,
  overrideCourtArtStyle,
  overrideCardFinish,
  overrideFourColorSuits,
  overrideCustomOverrides,
}) => {
  const { cardDesign } = useTheme();

  const deckStyle = overrideDeckStyle || cardDesign?.deckStyle || 'vintage-ivory';
  const backStyle = overrideBackStyle || cardDesign?.backStyle || 'vintage-navy-cartouche';
  const largeRank = (overrideCornerRankSize ?? cardDesign?.cornerRankSize) === 'large';
  const courtArtStyle = overrideCourtArtStyle ?? cardDesign?.courtArtStyle ?? 'vintage-illustrated';
  const cardFinish = overrideCardFinish ?? cardDesign?.cardFinish ?? 'linen';
  const fourColorSuits = overrideFourColorSuits ?? Boolean(cardDesign?.fourColorSuits);

  const customOverrides = overrideCustomOverrides || cardDesign?.customOverrides;
  const cardKey = card ? `${card.suit}-${card.rank}` : '';
  const deckCardKey = card ? `${deckStyle}-${card.suit}-${card.rank}` : '';
  const override = card ? (customOverrides?.[deckCardKey] || customOverrides?.[cardKey] || customOverrides?.[card.id]) : undefined;
  const effectiveRank = override?.rank || (card ? card.rank : '');
  const effectiveSuit = override?.suitSymbol || (card ? card.suit : 'SPADES');
  const showBorder = override?.showBorder ?? true;
  const borderStyle = override?.borderStyle ?? 'double';

  const sizeClasses = {
    xs: 'w-7 h-10 text-[8px] rounded-[4px]',
    sm: 'w-12 h-[68px] sm:w-14 sm:h-[78px] text-[10px] sm:text-xs rounded-[7px]',
    md: 'w-[58px] h-[82px] sm:w-[74px] sm:h-[104px] md:w-[86px] md:h-[120px] lg:w-[96px] lg:h-[134px] text-xs sm:text-sm rounded-[9px] sm:rounded-[10px]',
    lg: 'w-24 h-[134px] sm:w-28 sm:h-[157px] text-sm sm:text-base rounded-[11px]',
  };

  // ---------------- FACE DOWN CARDS ----------------
  if (isFaceDown || !card) {
    return (
      <div
        className={`relative flex-shrink-0 ${sizeClasses[size]} overflow-hidden border border-black/40 shadow-[0_6px_16px_rgba(0,0,0,0.55)] select-none ${className}`}
      >
        <LuxuryCardBack backStyle={backStyle} />
      </div>
    );
  }

  const pal = getDeckPalette(deckStyle);
  const surfaceBg = override?.cardFaceColor || pal.surface;
  const baseInk = getSuitInk(effectiveSuit as any, pal, fourColorSuits);
  const inkColor = override?.tint || baseInk;
  const isCourt = effectiveRank === 'J' || effectiveRank === 'Q' || effectiveRank === 'K';
  const isAceOfSpades = effectiveSuit === 'SPADES' && effectiveRank === 'A';
  const pipCoords = PIP_LAYOUTS[effectiveRank];
  const customScale = override?.scale ?? 1.0;
  const customOffsetX = override?.offsetX ?? 0;
  const customOffsetY = override?.offsetY ?? 0;

  return (
    <div
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      style={{
        background: surfaceBg,
        boxShadow: isSelected
          ? `0 0 0 2.5px #fbbf24, 0 18px 34px -6px rgba(0, 0, 0, 0.85), 0 0 24px rgba(251, 191, 36, 0.55)`
          : isTableCard
          ? `${pal.highlightEdge}, 0 12px 28px rgba(0, 0, 0, 0.72)`
          : isPlayable
          ? `${pal.highlightEdge}, 0 8px 20px rgba(0, 0, 0, 0.6)`
          : `${pal.highlightEdge}, 0 4px 10px rgba(0, 0, 0, 0.45)`,
        borderColor: isSelected
          ? '#fbbf24'
          : isPlayable
          ? pal.isDarkFace
            ? '#e5c15e'
            : '#b48a2c'
          : cardFinish === 'foil-edge'
          ? pal.goldHex
          : pal.outerBorder,
      }}
      className={`
        relative flex-shrink-0 ${sizeClasses[size]}
        border ${
          isSelected
            ? 'z-40 cursor-pointer brightness-105'
            : isTableCard
            ? ''
            : isPlayable
            ? 'hover:-translate-y-2.5 hover:z-30 cursor-pointer'
            : isDimmed
            ? 'cursor-not-allowed'
            : 'cursor-pointer'
        }
        transition-[transform,box-shadow,border-color,filter] duration-150 ease-out select-none overflow-hidden
        ${className}
      `}
    >
      <div
        className="absolute inset-0 w-full h-full flex items-center justify-center transition-transform"
        style={{
          transform: `scale(${customScale}) translate(${customOffsetX}px, ${customOffsetY}px)`,
        }}
      >
      {/* Cardstock Finish Overlay */}
      {cardFinish === 'linen' && (
        <div
          className="absolute inset-0 pointer-events-none opacity-[0.045]"
          style={{
            backgroundImage:
              'repeating-linear-gradient(0deg, currentColor 0, currentColor 1px, transparent 1px, transparent 3px), repeating-linear-gradient(90deg, currentColor 0, currentColor 1px, transparent 1px, transparent 3px)',
          }}
        />
      )}

      {cardFinish === 'foil-edge' && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'linear-gradient(128deg, rgba(255,255,255,0.16) 0%, transparent 42%, rgba(251,191,36,0.14) 100%)',
          }}
        />
      )}

      {/* Inner Engraved Hairline Frame */}
      {showBorder && (
        <>
          <div
            className="absolute inset-[3px] sm:inset-[4px] rounded-[6px] sm:rounded-[7px] border pointer-events-none"
            style={{
              borderColor: cardFinish === 'foil-edge' ? pal.goldHex : pal.innerFrame,
              borderStyle: borderStyle === 'double' ? 'double' : borderStyle === 'none' ? 'none' : 'solid',
              borderWidth: borderStyle === 'double' ? '2.5px' : borderStyle === 'none' ? '0px' : '1px',
            }}
          />
          {borderStyle === 'filigree' && (
            <>
              {/* Top-Right Corner Filigree Bracket */}
              <div className="absolute top-[4px] right-[4px] w-3 h-3 sm:w-4 sm:h-4 pointer-events-none opacity-80">
                <svg viewBox="0 0 20 20" className="w-full h-full fill-none stroke-amber-400 stroke-[1.2]">
                  <path d="M19 1 L8 1 C14 1 19 6 19 12 Z" />
                  <circle cx="15" cy="5" r="1.2" className="fill-amber-400" />
                  <path d="M10 1 Q19 1 19 10" />
                </svg>
              </div>
              {/* Bottom-Left Corner Filigree Bracket */}
              <div className="absolute bottom-[4px] left-[4px] w-3 h-3 sm:w-4 sm:h-4 pointer-events-none opacity-80 rotate-180">
                <svg viewBox="0 0 20 20" className="w-full h-full fill-none stroke-amber-400 stroke-[1.2]">
                  <path d="M19 1 L8 1 C14 1 19 6 19 12 Z" />
                  <circle cx="15" cy="5" r="1.2" className="fill-amber-400" />
                  <path d="M10 1 Q19 1 19 10" />
                </svg>
              </div>
            </>
          )}
        </>
      )}

      {/* Top-Left Corner Index */}
      <div
        style={{ color: inkColor }}
        className={`absolute top-1 left-1 sm:top-1.5 sm:left-1.5 flex flex-col items-center leading-none z-10 ${
          largeRank ? 'w-[16px] sm:w-[21px] md:w-[24px]' : 'w-[14px] sm:w-[18px] md:w-[20px]'
        }`}
      >
        <span
          className={`font-display font-extrabold tabular-nums ${
            card.rank === '10'
              ? largeRank
                ? 'text-[12px] sm:text-sm md:text-[15px] tracking-[-0.09em]'
                : 'text-[10px] sm:text-[11px] md:text-[13px] tracking-[-0.09em]'
              : largeRank
              ? 'text-[13px] sm:text-base md:text-lg tracking-tight'
              : 'text-[11px] sm:text-xs md:text-sm tracking-tight'
          }`}
        >
          {effectiveRank}
        </span>
        <div className={largeRank ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 mt-[1px]' : 'w-2.5 h-2.5 sm:w-3 sm:h-3 mt-[1px]'}>
          <StyledSuitSvg suit={effectiveSuit as any} styleVariant={override?.styleVariant} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
        </div>
      </div>

      {/* Center Card Artwork */}
      {size === 'sm' || size === 'xs' ? (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className={size === 'xs' ? 'w-3.5 h-3.5' : 'w-6 h-7 sm:w-7 sm:h-8'}>
            <StyledSuitSvg suit={effectiveSuit as any} styleVariant={override?.styleVariant} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
          </div>
        </div>
      ) : isAceOfSpades ? (
        <div className="absolute inset-[14%] flex flex-col items-center justify-center pointer-events-none">
          <div className="relative w-12 h-14 sm:w-14 sm:h-16 md:w-16 md:h-[74px] flex items-center justify-center">
            <svg viewBox="0 0 64 72" className="absolute inset-0 w-full h-full opacity-80" aria-hidden="true">
              <ellipse cx="32" cy="34" rx="26" ry="30" fill="none" stroke={pal.goldHex} strokeWidth="1" strokeDasharray="3 2" />
              <ellipse cx="32" cy="34" rx="22" ry="25" fill="none" stroke={pal.goldHex} strokeWidth="0.8" />
            </svg>
            <div className="w-7 h-8 sm:w-9 sm:h-10 md:w-10 md:h-11 relative z-10 -mt-1">
              <StyledSuitSvg suit={effectiveSuit as any} styleVariant={override?.styleVariant} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
            </div>
          </div>
          <span
            style={{ color: inkColor }}
            className="text-[6px] sm:text-[7px] md:text-[8px] font-display uppercase tracking-[0.2em] font-bold -mt-1 opacity-85"
          >
            FIRST LEAD
          </span>
        </div>
      ) : isCourt ? (
        <div className="absolute inset-x-[19%] inset-y-[11%] flex items-center justify-center pointer-events-none">
          <HeraldicCourtSvg
            rank={effectiveRank as 'J' | 'Q' | 'K'}
            suit={effectiveSuit as any}
            deckStyle={deckStyle}
            courtArtStyle={courtArtStyle}
            styleVariant={override?.styleVariant}
            fourColorSuits={fourColorSuits}
          />
        </div>
      ) : pipCoords ? (
        <div className="absolute inset-x-[21%] inset-y-[12%] pointer-events-none">
          {pipCoords.map((pt, i) => (
            <div
              key={i}
              style={{
                left: `${pt.x}%`,
                top: `${pt.y}%`,
                transform: `translate(-50%, -50%) ${pt.flip ? 'rotate(180deg)' : ''}`,
              }}
              className="absolute w-3 h-3.5 sm:w-3.5 sm:h-4 md:w-4 md:h-[18px]"
            >
              <StyledSuitSvg suit={effectiveSuit as any} styleVariant={override?.styleVariant} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
            </div>
          ))}
        </div>
      ) : (
        /* Aces (Hearts / Diamonds / Clubs) */
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="w-8 h-9 sm:w-10 sm:h-11 md:w-12 md:h-[52px]">
            <StyledSuitSvg suit={effectiveSuit as any} styleVariant={override?.styleVariant} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
          </div>
        </div>
      )}

      {/* Bottom-Right Inverted Corner Index */}
      <div
        style={{ color: inkColor }}
        className={`absolute bottom-1 right-1 sm:bottom-1.5 sm:right-1.5 flex flex-col items-center leading-none rotate-180 z-10 ${
          largeRank ? 'w-[16px] sm:w-[21px] md:w-[24px]' : 'w-[14px] sm:w-[18px] md:w-[20px]'
        }`}
      >
        <span
          className={`font-display font-extrabold tabular-nums ${
            card.rank === '10'
              ? largeRank
                ? 'text-[12px] sm:text-sm md:text-[15px] tracking-[-0.09em]'
                : 'text-[10px] sm:text-[11px] md:text-[13px] tracking-[-0.09em]'
              : largeRank
              ? 'text-[13px] sm:text-base md:text-lg tracking-tight'
              : 'text-[11px] sm:text-xs md:text-sm tracking-tight'
          }`}
        >
          {effectiveRank}
        </span>
        <div className={largeRank ? 'w-3 h-3 sm:w-3.5 sm:h-3.5 mt-[1px]' : 'w-2.5 h-2.5 sm:w-3 sm:h-3 mt-[1px]'}>
          <StyledSuitSvg suit={effectiveSuit as any} styleVariant={override?.styleVariant} deckStyle={deckStyle} fourColorSuits={fourColorSuits} className="w-full h-full" />
        </div>
      </div>

      {/* Playable Top Accent Hairline */}
      {isPlayable && !isSelected && (
        <div
          className="absolute inset-x-0 top-0 h-[2px] pointer-events-none"
          style={{ background: 'linear-gradient(90deg, transparent, #f5d77f, transparent)' }}
        />
      )}

      {/* Non-muddy Dimmed Veil for Unplayable Cards */}
      {isDimmed && (
        <div className="absolute inset-0 bg-slate-950/50 backdrop-saturate-50 pointer-events-none z-20" />
      )}
      </div>
    </div>
  );
};
