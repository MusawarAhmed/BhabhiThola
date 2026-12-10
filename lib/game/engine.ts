import { Card, Suit, Rank, PlayedCard, PlayerPrivate, PlayerPublic } from '../types/game';

export const SUITS: Suit[] = ['SPADES', 'HEARTS', 'CLUBS', 'DIAMONDS'];
export const RANKS: Rank[] = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];

export const SUIT_SYMBOLS: Record<Suit, string> = {
  SPADES: '♠',
  HEARTS: '♥',
  DIAMONDS: '♦',
  CLUBS: '♣',
};

export const SUIT_COLORS: Record<Suit, string> = {
  SPADES: 'text-slate-900',
  HEARTS: 'text-red-600',
  DIAMONDS: 'text-red-600',
  CLUBS: 'text-slate-900',
};

export function getRankValue(rank: Rank): number {
  switch (rank) {
    case '2': return 2;
    case '3': return 3;
    case '4': return 4;
    case '5': return 5;
    case '6': return 6;
    case '7': return 7;
    case '8': return 8;
    case '9': return 9;
    case '10': return 10;
    case 'J': return 11;
    case 'Q': return 12;
    case 'K': return 13;
    case 'A': return 14;
  }
}

export function createDeck(deckType: 'single' | 'double' = 'single'): Card[] {
  const deck: Card[] = [];
  const copies = deckType === 'double' ? 2 : 1;

  for (let copy = 1; copy <= copies; copy++) {
    for (const suit of SUITS) {
      for (const rank of RANKS) {
        deck.push({
          id: copies > 1 ? `${suit}-${rank}-d${copy}` : `${suit}-${rank}`,
          suit,
          rank,
          value: getRankValue(rank),
        });
      }
    }
  }
  return deck;
}

export function shuffleDeck(cards: Card[]): Card[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

export function sortHand(cards: Card[]): Card[] {
  const suitOrder: Record<Suit, number> = {
    SPADES: 1,
    HEARTS: 2,
    CLUBS: 3,
    DIAMONDS: 4,
  };

  return [...cards].sort((a, b) => {
    if (suitOrder[a.suit] !== suitOrder[b.suit]) {
      return suitOrder[a.suit] - suitOrder[b.suit];
    }
    return b.value - a.value;
  });
}

export function dealCards(
  playerCount: number,
  deckType: 'single' | 'double' = 'single'
): Card[][] {
  const deck = shuffleDeck(createDeck(deckType));
  const hands: Card[][] = Array.from({ length: playerCount }, () => []);

  for (let i = 0; i < deck.length; i++) {
    hands[i % playerCount].push(deck[i]);
  }

  return hands.map(sortHand);
}

export function findAceOfSpadesHolder(players: { id: string; cards: Card[] }[]): string | null {
  for (const player of players) {
    if (player.cards.some((c) => c.suit === 'SPADES' && c.rank === 'A')) {
      return player.id;
    }
  }
  return players[0]?.id || null;
}

export function canPlayCard(
  card: Card,
  playerHand: Card[],
  suitLed: Suit | null,
  isFirstTrickOfGame: boolean
): { allowed: boolean; reason?: string } {
  if (isFirstTrickOfGame && suitLed === null) {
    if (card.suit === 'SPADES' && card.rank === 'A') {
      return { allowed: true };
    }
    return { allowed: false, reason: 'Game must be opened with the Ace of Spades (A♠)' };
  }

  if (!suitLed) {
    return { allowed: true };
  }

  const hasSuit = playerHand.some((c) => c.suit === suitLed);
  if (hasSuit) {
    if (card.suit === suitLed) {
      return { allowed: true };
    }
    return { allowed: false, reason: `You must follow suit (${suitLed})` };
  }

  return { allowed: true };
}

export interface TrickResult {
  type: 'thola' | 'win';
  penalizedPlayerId?: string;
  penalizedPlayerName?: string;
  tholaGiverPlayerId?: string;
  tholaGiverPlayerName?: string;
  cardsAdded?: Card[];
  winnerPlayerId?: string;
  winnerPlayerName?: string;
  nextLeadPlayerId: string;
}

export function evaluateTrick(
  currentTrick: PlayedCard[],
  suitLed: Suit,
  isFirstTrickOfGame: boolean = false
): TrickResult {
  // CRITICAL OFFICIAL BHABHI RULE: First trick (Ace of Spades opening) CANNOT result in a Thulla!
  // Any off-suit cards played in trick 1 are simply thrown away to the discard pile without penalty.
  if (isFirstTrickOfGame) {
    const suitCards = currentTrick.filter((p) => p.card.suit === suitLed);
    let highestPlay = suitCards[0] || currentTrick[0];
    for (const play of suitCards) {
      if (play.card.value > highestPlay.card.value) {
        highestPlay = play;
      }
    }
    return {
      type: 'win',
      winnerPlayerId: highestPlay.playerId,
      winnerPlayerName: highestPlay.playerName,
      nextLeadPlayerId: highestPlay.playerId,
    };
  }

  const hasThola = currentTrick.some((p) => p.card.suit !== suitLed);

  if (hasThola) {
    const tholaPlay = currentTrick.find((p) => p.card.suit !== suitLed);
    const suitCards = currentTrick.filter((p) => p.card.suit === suitLed);
    let highestPlay = suitCards[0];
    for (const play of suitCards) {
      if (play.card.value > highestPlay.card.value) {
        highestPlay = play;
      }
    }

    const allCardsInTrick = currentTrick.map((p) => p.card);

    return {
      type: 'thola',
      penalizedPlayerId: highestPlay.playerId,
      penalizedPlayerName: highestPlay.playerName,
      tholaGiverPlayerId: tholaPlay?.playerId,
      tholaGiverPlayerName: tholaPlay?.playerName,
      cardsAdded: allCardsInTrick,
      nextLeadPlayerId: highestPlay.playerId,
    };
  }

  let winningPlay = currentTrick[0];
  for (const play of currentTrick) {
    if (play.card.value > winningPlay.card.value) {
      winningPlay = play;
    }
  }

  return {
    type: 'win',
    winnerPlayerId: winningPlay.playerId,
    winnerPlayerName: winningPlay.playerName,
    nextLeadPlayerId: winningPlay.playerId,
  };
}

export function getNextActivePlayer(
  activePlayers: PlayerPublic[],
  currentPlayerId: string
): string | null {
  // STRICT FILTER: A player is only active if NOT safe AND holds at least 1 card!
  const eligible = activePlayers.filter((p) => !p.isSafe && (p.cardCount ?? 0) > 0);
  if (eligible.length === 0) return null;
  if (eligible.length === 1) return eligible[0].id;
  const currentIndex = eligible.findIndex((p) => p.id === currentPlayerId);
  if (currentIndex === -1) return eligible[0].id;
  const nextIndex = (currentIndex + 1) % eligible.length;
  return eligible[nextIndex].id;
}

/**
 * Finds the immediate next active player in clockwise seat order starting from a given seat.
 * Used when a trick winner or leader becomes SAFE (0 cards) and cannot lead the next trick.
 */
export function getNextClockwiseLead(
  allPlayers: { id: string; seat: number; isSafe: boolean; cardCount: number }[],
  fromSeat: number
): string | null {
  const eligible = allPlayers.filter((p) => !p.isSafe && p.cardCount > 0);
  if (eligible.length === 0) return null;
  if (eligible.length === 1) return eligible[0].id;

  const sortedBySeat = [...allPlayers].sort((a, b) => a.seat - b.seat);
  const afterSeat = sortedBySeat.filter((p) => p.seat > fromSeat && !p.isSafe && p.cardCount > 0);
  if (afterSeat.length > 0) {
    return afterSeat[0].id;
  }

  const wrapped = sortedBySeat.filter((p) => !p.isSafe && p.cardCount > 0);
  return wrapped.length > 0 ? wrapped[0].id : eligible[0].id;
}

/**
 * Strategic Bhabhi Thola Bot Engine (Novice / Pro / Shark)
 */
export function getSmartBotMove(
  botHand: Card[],
  currentTrick: PlayedCard[],
  suitLed: Suit | null,
  isFirstTrickOfGame: boolean,
  eligiblePlayersCount: number,
  brokenSuits: Suit[] = [],
  difficulty: 'novice' | 'pro' | 'shark' = 'pro',
  playedCardsHistory: Card[] = []
): Card {
  // 1. Mandatory Ace of Spades on game opening
  if (isFirstTrickOfGame && !suitLed) {
    const aceOfSpades = botHand.find((c) => c.suit === 'SPADES' && c.rank === 'A');
    if (aceOfSpades) return aceOfSpades;
  }

  // Novice tier: plays simple, readable legal moves without card counting
  if (difficulty === 'novice') {
    if (!suitLed) {
      const sorted = [...botHand].sort((a, b) => a.value - b.value);
      return sorted[Math.min(sorted.length - 1, Math.floor(Math.random() * Math.min(3, sorted.length)))];
    }
    const matching = botHand.filter((c) => c.suit === suitLed).sort((a, b) => a.value - b.value);
    if (matching.length > 0) {
      return matching[Math.floor(Math.random() * matching.length)];
    }
    const high = [...botHand].sort((a, b) => b.value - a.value);
    return high[0];
  }

  // Track cards seen so far (history + current trick + own hand) for Shark inference
  const seenCardKeys = new Set<string>();
  if (difficulty === 'shark') {
    for (const c of playedCardsHistory) seenCardKeys.add(`${c.suit}-${c.rank}`);
    for (const p of currentTrick) seenCardKeys.add(`${p.card.suit}-${p.card.rank}`);
    for (const c of botHand) seenCardKeys.add(`${c.suit}-${c.rank}`);
  }

  const countUnseenHigherInSuit = (card: Card): number => {
    let higher = 0;
    for (let v = card.value + 1; v <= 14; v++) {
      const rank = RANKS[v - 2];
      if (!seenCardKeys.has(`${card.suit}-${rank}`)) {
        higher++;
      }
    }
    return higher;
  };

  // 2. Bot is LEADING a new trick (suitLed === null)
  if (!suitLed) {
    const suitCounts = botHand.reduce<Record<Suit, Card[]>>(
      (acc, c) => {
        acc[c.suit].push(c);
        return acc;
      },
      { SPADES: [], HEARTS: [], CLUBS: [], DIAMONDS: [] }
    );

    const unbrokenSuits = Object.entries(suitCounts).filter(
      ([suit, cards]) => cards.length > 0 && !brokenSuits.includes(suit as Suit)
    );

    if (difficulty === 'shark' && unbrokenSuits.length > 0) {
      // Shark prefers leading a suit where higher cards are still out with opponents so it won't hold lead
      unbrokenSuits.sort((a, b) => {
        const aLowest = [...a[1]].sort((x, y) => x.value - y.value)[0];
        const bLowest = [...b[1]].sort((x, y) => x.value - y.value)[0];
        const aScore = a[1].length + countUnseenHigherInSuit(aLowest) * 1.5;
        const bScore = b[1].length + countUnseenHigherInSuit(bLowest) * 1.5;
        return bScore - aScore;
      });
      const targetCards = [...unbrokenSuits[0][1]].sort((a, b) => a.value - b.value);
      return targetCards[0];
    }

    if (unbrokenSuits.length > 0) {
      unbrokenSuits.sort((a, b) => b[1].length - a[1].length);
      const targetSuitCards = unbrokenSuits[0][1];
      const sortedLowToHigh = [...targetSuitCards].sort((a, b) => a.value - b.value);
      return sortedLowToHigh[0];
    }

    const availableSuits = Object.values(suitCounts).filter((cards) => cards.length > 0);
    availableSuits.sort((a, b) => b.length - a.length);

    if (availableSuits.length > 0) {
      const sorted = [...availableSuits[0]].sort((a, b) => a.value - b.value);
      return sorted[0];
    }

    return [...botHand].sort((a, b) => a.value - b.value)[0];
  }

  // 3. Bot must follow suit or has a Thola opportunity
  const matchingCards = botHand.filter((c) => c.suit === suitLed);

  // === SCENARIO A: Bot HAS the suit led ===
  if (matchingCards.length > 0) {
    const sortedMatching = [...matchingCards].sort((a, b) => a.value - b.value);
    const highestSuitInTrick = Math.max(
      ...currentTrick.filter((p) => p.card.suit === suitLed).map((p) => p.card.value)
    );
    const hasTholaOccurred = currentTrick.some((p) => p.card.suit !== suitLed);
    const isLastPlayer = currentTrick.length + 1 >= eligiblePlayersCount;

    // Subcase A1: Someone already threw a Thola!
    if (hasTholaOccurred) {
      const safeUnderCards = sortedMatching.filter((c) => c.value < highestSuitInTrick);
      if (safeUnderCards.length > 0) {
        return safeUnderCards[safeUnderCards.length - 1];
      }
      return sortedMatching[0];
    }

    // Subcase A2: Trick 1 (no Thola possible) OR bot is the LAST player to play
    if (isFirstTrickOfGame || isLastPlayer) {
      // Shark avoids winning a final trick if it only has 1 card left (Power Card trap)!
      if (difficulty === 'shark' && botHand.length === 1) {
        return sortedMatching[0];
      }
      return sortedMatching[sortedMatching.length - 1];
    }

    // Subcase A3: Safe under-play below table max
    const cardsBelowTableMax = sortedMatching.filter((c) => c.value < highestSuitInTrick);
    if (cardsBelowTableMax.length > 0) {
      return cardsBelowTableMax[cardsBelowTableMax.length - 1];
    }

    // Shark checks if a mid-high card is guaranteed beaten by unseen cards in the suit
    if (difficulty === 'shark') {
      const safeByCounting = [...sortedMatching]
        .reverse()
        .find((c) => countUnseenHigherInSuit(c) >= 2 && c.value < 13);
      if (safeByCounting) return safeByCounting;
    }

    return sortedMatching[0];
  }

  // === SCENARIO B: Bot does NOT have the suit led -> THOLA HIT! ===
  // Shark prefers dumping singleton Aces/Kings in unbroken suits to escape future Thola traps
  if (difficulty === 'shark') {
    const sortedDanger = [...botHand].sort((a, b) => {
      const aSuitCount = botHand.filter((x) => x.suit === a.suit).length;
      const bSuitCount = botHand.filter((x) => x.suit === b.suit).length;
      const aScore = a.value + (aSuitCount === 1 && a.value >= 11 ? 3 : 0);
      const bScore = b.value + (bSuitCount === 1 && b.value >= 11 ? 3 : 0);
      return bScore - aScore;
    });
    return sortedDanger[0];
  }

  const dangerousHighCards = [...botHand].sort((a, b) => b.value - a.value);
  return dangerousHighCards[0];
}
