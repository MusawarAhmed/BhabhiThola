'use client';

import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  GameState,
  Card,
  ServerMessage,
  PlayerPublic,
  DeckType,
  BotSpeed,
  BotDifficulty,
} from '@/lib/types/game';
import { CardView, OrnateSuitSvg } from './CardView';
import { GameOverModal } from './GameOverModal';
import { DealerMachine } from './DealerMachine';
import { LeaderboardModal } from './LeaderboardModal';
import { TutorialModal } from './TutorialModal';
import { AppearanceModal } from './AppearanceModal';
import { SUIT_SYMBOLS } from '@/lib/game/engine';
import { playTableSound, SoundEffectType } from '@/lib/audio/sound-fx';
import {
  Crown,
  Copy,
  Check,
  Volume2,
  VolumeX,
  LogOut,
  Play,
  Flame,
  Shield,
  Bot,
  MessageSquare,
  Send,
  ArrowLeftRight,
  Sparkles,
  X,
  Users,
  HelpCircle,
  Clock,
  Layers,
  Trophy,
  GraduationCap,
  Palette,
} from 'lucide-react';
import { ProfileModal, UserProfile } from './ProfileModal';
import { useTheme } from '@/lib/theme/theme-context';
import { getEventBannerTheme } from '@/lib/theme/types';
import { getAuthHeaders } from '@/lib/auth/google-client';

interface GameTableProps {
  roomId: string;
  roomCode: string;
  playerId: string;
  playerName: string;
  playerAvatar?: string;
  onLeave: () => void;
  onLogout?: () => Promise<void> | void;
  onIdentityChange?: (playerId: string, playerName?: string, avatarUrl?: string) => void;
}

interface SeatCoordinate {
  left?: string;
  right?: string;
  top?: string;
  bottom?: string;
  transform?: string;
}

function getSeatCoordinates(totalSeats: number, seatOffsetFromMe: number): SeatCoordinate {
  if (seatOffsetFromMe === 0) {
    return { left: '12%', bottom: '-22px', transform: 'none' };
  }

  const PRESET_COORDS: Record<number, SeatCoordinate[]> = {
    2: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '50%', top: '-26px', transform: 'translateX(-50%)' },
    ],
    3: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '18%', top: '-22px', transform: 'none' },
      { right: '18%', top: '-22px', transform: 'none' },
    ],
    4: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '-6px', top: '50%', transform: 'translateY(-50%)' },
      { left: '50%', top: '-26px', transform: 'translateX(-50%)' },
      { right: '-6px', top: '50%', transform: 'translateY(-50%)' },
    ],
    5: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '-6px', top: '65%', transform: 'translateY(-50%)' },
      { left: '22%', top: '-22px', transform: 'none' },
      { right: '22%', top: '-22px', transform: 'none' },
      { right: '-6px', top: '65%', transform: 'translateY(-50%)' },
    ],
    6: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '-6px', top: '65%', transform: 'translateY(-50%)' },
      { left: '14%', top: '-22px', transform: 'none' },
      { left: '50%', top: '-26px', transform: 'translateX(-50%)' },
      { right: '14%', top: '-22px', transform: 'none' },
      { right: '-6px', top: '65%', transform: 'translateY(-50%)' },
    ],
    7: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '-6px', top: '70%', transform: 'translateY(-50%)' },
      { left: '-2px', top: '28%', transform: 'translateY(-50%)' },
      { left: '30%', top: '-24px', transform: 'none' },
      { right: '30%', top: '-24px', transform: 'none' },
      { right: '-2px', top: '28%', transform: 'translateY(-50%)' },
      { right: '-6px', top: '70%', transform: 'translateY(-50%)' },
    ],
    8: [
      { left: '12%', bottom: '-22px', transform: 'none' },
      { left: '-6px', top: '70%', transform: 'translateY(-50%)' },
      { left: '-2px', top: '28%', transform: 'translateY(-50%)' },
      { left: '24%', top: '-24px', transform: 'none' },
      { left: '50%', top: '-26px', transform: 'translateX(-50%)' },
      { right: '24%', top: '-24px', transform: 'none' },
      { right: '-2px', top: '28%', transform: 'translateY(-50%)' },
      { right: '-6px', top: '70%', transform: 'translateY(-50%)' },
    ],
  };

  const seatsForCount = PRESET_COORDS[totalSeats] || PRESET_COORDS[4];
  return seatsForCount[seatOffsetFromMe] || { left: '50%', top: '0', transform: 'translate(-50%, -50%)' };
}

export const GameTable: React.FC<GameTableProps> = ({
  roomId,
  roomCode,
  playerId,
  playerName,
  playerAvatar,
  onLeave,
  onLogout,
  onIdentityChange,
}) => {
  const { theme, cardDesign, animationSettings, activeEvent, t, fanDensity } = useTheme();
  const [gameState, setGameState] = useState<GameState | null>(null);
  const lastStateJsonRef = useRef<string>('');
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [showChatMobile, setShowChatMobile] = useState(false);
  const [showMatchStatusMobile, setShowMatchStatusMobile] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showRules, setShowRules] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showAppearance, setShowAppearance] = useState(false);
  const [unreadChatCount, setUnreadChatCount] = useState<number>(0);
  const lastReadCountRef = useRef<number>(0);
  const [chatInput, setChatInput] = useState('');
  const [sortMode, setSortMode] = useState<'suit' | 'rank'>('suit');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [tholaNotification, setTholaNotification] = useState<{
    name: string;
    count: number;
  } | null>(null);
  const [turnCountdown, setTurnCountdown] = useState<number>(15);

  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);
  const mobileChatScrollRef = useRef<HTMLDivElement | null>(null);
  const desktopChatScrollRef = useRef<HTMLDivElement | null>(null);
  const recordedRoundRef = useRef<number | null>(null);
  const autoPlayedTurnRef = useRef<string | null>(null);
  const prevTurnIdRef = useRef<string | null>(null);
  const prevSafeCountRef = useRef<number>(0);
  const prevDealingRef = useRef<boolean>(false);
  const prevResolvingTypeRef = useRef<string | null>(null);
  const touchStartRef = useRef<{ cardId: string; y: number; x: number; time: number } | null>(null);
  const touchedRecentlyRef = useRef<boolean>(false);

  // Deselect card on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && selectedCardId) {
        setSelectedCardId(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedCardId]);

  // Unread chat tracker
  useEffect(() => {
    const totalMsgs = gameState?.chatMessages?.length || 0;
    if (showChatMobile) {
      lastReadCountRef.current = totalMsgs;
      setUnreadChatCount(0);
    } else {
      const diff = totalMsgs - lastReadCountRef.current;
      setUnreadChatCount(diff > 0 ? diff : 0);
    }
  }, [gameState?.chatMessages, showChatMobile]);

  // Record Game Stats cleanly once per round completion
  useEffect(() => {
    if (gameState?.status === 'game_over') {
      const currentRound = gameState.roundNumber || 1;
      if (recordedRoundRef.current === currentRound) return;
      recordedRoundRef.current = currentRound;

      const me = gameState.players.find((p) => p.id === playerId);
      const isSafe = Boolean(me?.isSafe);
      const isBhabhi = Boolean(me?.isBhabhi || gameState.bhabhiPlayerId === playerId);

      const stored = localStorage.getItem('bhabhi_user_profile');
      let isGuest = true;
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          isGuest = parsed.authProvider === 'guest';
          parsed.gamesPlayed = (parsed.gamesPlayed || 0) + 1;
          if (isSafe) parsed.gamesWon = (parsed.gamesWon || 0) + 1;
          if (isBhabhi) parsed.bhabhiCount = (parsed.bhabhiCount || 0) + 1;
          if (isGuest) parsed.guestGamesPlayed = (parsed.guestGamesPlayed || 0) + 1;
          localStorage.setItem('bhabhi_user_profile', JSON.stringify(parsed));
        } catch {}
      }

      fetch('/api/auth', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          action: 'RECORD_GAME_STATS',
          roomId,
          isSafe,
          isBhabhi,
        }),
      }).catch(() => {});
    }
  }, [gameState?.status, gameState?.roundNumber, gameState?.bhabhiPlayerId, gameState?.players, playerId, roomId]);

  const dispatchAction = useCallback(
    async (action: {
      type:
        | 'START_GAME'
        | 'PLAY_CARD'
        | 'RESET_GAME'
        | 'ADD_BOT'
        | 'SEND_CHAT'
        | 'SET_DECK_TYPE'
        | 'SET_MAX_PLAYERS'
        | 'SET_TABLE_OPTIONS'
        | 'TOGGLE_REMATCH_READY'
        | 'UPDATE_PROFILE'
        | 'START_NEXT_ROUND'
        | 'LEAVE_ROOM';
      cardId?: string;
      chatText?: string;
      isReaction?: boolean;
      deckType?: DeckType;
      maxPlayers?: number;
      botSpeed?: BotSpeed;
      botDifficulty?: BotDifficulty;
      turnSecondsLimit?: number;
      playerName?: string;
      playerAvatar?: string;
    }) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        wsRef.current.send(
          JSON.stringify({
            ...action,
            roomId,
            playerId,
          })
        );
        return;
      }

      try {
        const res = await fetch('/api/rooms/action', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            roomId,
            playerId,
            type: action.type,
            cardId: action.cardId,
            chatText: action.chatText,
            isReaction: action.isReaction,
            deckType: action.deckType,
            maxPlayers: action.maxPlayers,
            botSpeed: action.botSpeed,
            botDifficulty: action.botDifficulty,
            turnSecondsLimit: action.turnSecondsLimit,
            playerName: action.playerName,
            playerAvatar: action.playerAvatar,
          }),
        });
        const data = await res.json();
        if (data.state) {
          lastStateJsonRef.current = JSON.stringify(data.state);
          setGameState(data.state);
        }
        if (data.error) {
          setErrorMsg(data.error);
          setTimeout(() => setErrorMsg(null), 3000);
        }
      } catch (err: any) {
        setErrorMsg('Action failed: ' + err.message);
        setTimeout(() => setErrorMsg(null), 3000);
      }
    },
    [roomId, playerId]
  );

  // Pure Countdown Tick Effect respecting turnSecondsLimit (0 = Unlimited)
  useEffect(() => {
    const limit = gameState?.turnSecondsLimit ?? 15;
    if (
      limit === 0 ||
      gameState?.status !== 'in_progress' ||
      gameState?.trickResolving ||
      gameState?.isDealing
    ) {
      return;
    }

    autoPlayedTurnRef.current = null;
    setTurnCountdown(limit);

    const interval = setInterval(() => {
      setTurnCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(interval);
  }, [
    gameState?.currentTurnPlayerId,
    gameState?.currentTrick?.length,
    gameState?.status,
    gameState?.trickResolving,
    gameState?.isDealing,
    gameState?.turnSecondsLimit,
  ]);

  // Separate Auto-Play Effect on Timeout
  useEffect(() => {
    const limit = gameState?.turnSecondsLimit ?? 15;
    if (
      limit === 0 ||
      turnCountdown !== 0 ||
      gameState?.status !== 'in_progress' ||
      gameState?.trickResolving ||
      gameState?.isDealing ||
      gameState?.currentTurnPlayerId !== playerId
    ) {
      return;
    }

    const turnSignature = `${gameState.roundNumber}:${gameState.currentTrick?.length || 0}:${gameState.currentTurnPlayerId}`;
    if (autoPlayedTurnRef.current === turnSignature) return;

    const myCards = gameState.myCards || [];
    const playableCard = myCards.find((c) => {
      const hasSuitLed = Boolean(
        gameState.suitLed && myCards.some((sc) => sc.suit === gameState.suitLed)
      );
      const matchesSuit = gameState.suitLed ? c.suit === gameState.suitLed : true;
      const canFollow = hasSuitLed ? matchesSuit : true;
      const firstMoveValid =
        !gameState.isFirstTrickOfGame ||
        Boolean(gameState.suitLed) ||
        (c.suit === 'SPADES' && c.rank === 'A');
      return canFollow && firstMoveValid;
    });

    if (playableCard) {
      autoPlayedTurnRef.current = turnSignature;
      dispatchAction({ type: 'PLAY_CARD', cardId: playableCard.id });
      setSelectedCardId(null);
    }
  }, [turnCountdown, gameState, playerId, dispatchAction]);

  // Web Audio Sound Synthesizer Wrapper
  const playSound = useCallback(
    (type: SoundEffectType) => {
      playTableSound(type, soundEnabled, animationSettings.soundPack);
    },
    [soundEnabled, animationSettings.soundPack]
  );

  // Sound cues for dealing, your turn, safe exits, and trick wins
  useEffect(() => {
    if (!gameState) return;

    if (gameState.isDealing && !prevDealingRef.current) {
      playSound('deal');
    }
    prevDealingRef.current = Boolean(gameState.isDealing);

    if (
      gameState.status === 'in_progress' &&
      !gameState.isDealing &&
      !gameState.trickResolving &&
      gameState.currentTurnPlayerId === playerId &&
      prevTurnIdRef.current !== playerId
    ) {
      playSound('turn');
    }
    prevTurnIdRef.current = gameState.currentTurnPlayerId;

    const safeCount = gameState.safePlayersOrder?.length || 0;
    if (safeCount > prevSafeCountRef.current) {
      playSound('safe');
    }
    prevSafeCountRef.current = safeCount;

    const bannerType = gameState.trickResolving ? gameState.trickResultBanner?.type || null : null;
    if (bannerType === 'win' && prevResolvingTypeRef.current !== 'win') {
      playSound('win');
    }
    prevResolvingTypeRef.current = bannerType;
  }, [gameState, playerId, playSound]);

  // Auto-scroll both mobile drawer and desktop chat cleanly
  useEffect(() => {
    if (mobileChatScrollRef.current) {
      mobileChatScrollRef.current.scrollTop = mobileChatScrollRef.current.scrollHeight;
    }
    if (desktopChatScrollRef.current) {
      desktopChatScrollRef.current.scrollTop = desktopChatScrollRef.current.scrollHeight;
    }
  }, [gameState?.chatMessages, showChatMobile]);

  const loadInitialState = useCallback(async () => {
    try {
      const avatarQuery = playerAvatar ? `&avatarUrl=${encodeURIComponent(playerAvatar)}` : '';
      const res = await fetch(
        `/api/rooms?roomId=${encodeURIComponent(roomId)}&playerId=${encodeURIComponent(
          playerId
        )}&playerName=${encodeURIComponent(playerName)}${avatarQuery}`
      );
      const data = await res.json();
      if (data.state) {
        lastStateJsonRef.current = JSON.stringify(data.state);
        setGameState(data.state);
      } else if (data.error) {
        setErrorMsg(data.error);
      }
    } catch (err) {
      console.warn('Initial state fetch error:', err);
    }
  }, [roomId, playerId, playerName, playerAvatar]);

  const handleServerMessage = useCallback(
    (msg: ServerMessage) => {
      if (msg.type === 'STATE_UPDATE' && msg.state) {
        const serialized = JSON.stringify(msg.state);
        if (serialized !== lastStateJsonRef.current) {
          lastStateJsonRef.current = serialized;
          setGameState(msg.state);
        }

        if (msg.tholaInfo) {
          playSound('thola');
          setTholaNotification({
            name: msg.tholaInfo.penalizedPlayerName,
            count: msg.tholaInfo.cardsCount,
          });
          setTimeout(() => setTholaNotification(null), 4000);
        }
      } else if (msg.type === 'ERROR' && msg.message) {
        setErrorMsg(msg.message);
        setTimeout(() => setErrorMsg(null), 3500);
      }
    },
    [playSound]
  );

  // Real-Time Transport (WebSocket + SSE + HTTP sync)
  useEffect(() => {
    loadInitialState();

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = window.location.host;
    const avatarQuery = playerAvatar ? `&avatarUrl=${encodeURIComponent(playerAvatar)}` : '';
    const wsUrl = `${protocol}//${host}/api/ws?roomId=${encodeURIComponent(
      roomId
    )}&playerId=${encodeURIComponent(playerId)}&playerName=${encodeURIComponent(playerName)}${avatarQuery}`;

    let usingSse = false;

    const startSse = () => {
      if (usingSse || sseRef.current) return;
      usingSse = true;

      const sse = new EventSource(
        `/api/rooms/stream?roomId=${encodeURIComponent(roomId)}&playerId=${encodeURIComponent(
          playerId
        )}`
      );
      sseRef.current = sse;

      sse.onmessage = (event) => {
        try {
          const msg: ServerMessage = JSON.parse(event.data);
          handleServerMessage(msg);
        } catch {}
      };
    };

    try {
      const ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setErrorMsg(null);
      };

      ws.onmessage = (event) => {
        try {
          const msg: ServerMessage = JSON.parse(event.data);
          handleServerMessage(msg);
        } catch {}
      };

      ws.onerror = () => startSse();
      ws.onclose = () => startSse();
    } catch {
      startSse();
    }

    const pollInterval = setInterval(() => {
      fetch(
        `/api/rooms?roomId=${encodeURIComponent(roomId)}&playerId=${encodeURIComponent(playerId)}`
      )
        .then((r) => r.json())
        .then((data) => {
          if (data.state) {
            const serialized = JSON.stringify(data.state);
            if (serialized !== lastStateJsonRef.current) {
              lastStateJsonRef.current = serialized;
              setGameState(data.state);
            }
          }
        })
        .catch(() => {});
    }, 1500);

    return () => {
      clearInterval(pollInterval);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    };
  }, [roomId, playerId, playerName, playerAvatar, loadInitialState, handleServerMessage]);

  const handleStartGame = () => {
    playSound('card');
    dispatchAction({ type: 'START_GAME' });
  };

  const handlePlaySelectedCard = () => {
    if (gameState?.trickResolving) {
      setErrorMsg('Resolving trick...');
      setTimeout(() => setErrorMsg(null), 2000);
      return;
    }
    if (!selectedCardId) {
      setErrorMsg('Select a card from your hand first.');
      setTimeout(() => setErrorMsg(null), 2200);
      return;
    }
    playSound('card');
    dispatchAction({ type: 'PLAY_CARD', cardId: selectedCardId });
    setSelectedCardId(null);
  };

  const handleCardClick = (card: Card, isPlayable: boolean) => {
    if (gameState?.trickResolving) return;

    if (selectedCardId === card.id) {
      playSound('card');
      setSelectedCardId(null);
      return;
    }

    if (!isPlayable) {
      if (selectedCardId) setSelectedCardId(null);
      playSound('error');

      if (gameState?.isFirstTrickOfGame && !gameState?.suitLed) {
        setErrorMsg('Opening move must lead with the Ace of Spades (A♠).');
      } else if (gameState?.suitLed) {
        setErrorMsg(`Must follow led suit: ${SUIT_SYMBOLS[gameState.suitLed]} ${gameState.suitLed}`);
      } else if (!isMyTurn) {
        setErrorMsg('Wait for your turn.');
      } else {
        setErrorMsg('Card cannot be played right now.');
      }
      setTimeout(() => setErrorMsg(null), 2500);
      return;
    }

    playSound('card');
    setSelectedCardId(card.id);
  };

  const handleCardDoubleClick = (card: Card, isPlayable: boolean) => {
    if (!isPlayable || !isMyTurn || gameState?.trickResolving || gameState?.isDealing) return;
    playSound('card');
    dispatchAction({ type: 'PLAY_CARD', cardId: card.id });
    setSelectedCardId(null);
  };

  const handleCardTouchStart = (card: Card, e: React.TouchEvent) => {
    if (e.touches.length > 0) {
      touchStartRef.current = {
        cardId: card.id,
        y: e.touches[0].clientY,
        x: e.touches[0].clientX,
        time: Date.now(),
      };
    }
  };

  const handleCardTouchEnd = (card: Card, isPlayable: boolean, e: React.TouchEvent) => {
    if (!touchStartRef.current || touchStartRef.current.cardId !== card.id) return;
    const start = touchStartRef.current;
    touchStartRef.current = null;

    if (e.changedTouches.length === 0) return;
    const deltaY = e.changedTouches[0].clientY - start.y;
    const deltaX = e.changedTouches[0].clientX - start.x;

    touchedRecentlyRef.current = true;
    setTimeout(() => {
      touchedRecentlyRef.current = false;
    }, 350);

    if (deltaY > 20 && Math.abs(deltaY) > Math.abs(deltaX)) {
      if (selectedCardId === card.id) {
        playSound('card');
        setSelectedCardId(null);
      }
      return;
    }

    if (deltaY < -30 && Math.abs(deltaY) > Math.abs(deltaX)) {
      if (isPlayable && isMyTurn && !gameState?.trickResolving) {
        playSound('card');
        dispatchAction({ type: 'PLAY_CARD', cardId: card.id });
        setSelectedCardId(null);
      } else {
        handleCardClick(card, isPlayable);
      }
      return;
    }

    if (Math.abs(deltaY) < 15 && Math.abs(deltaX) < 15) {
      handleCardClick(card, isPlayable);
    }
  };

  const handleToggleSort = () => {
    setSortMode((prev) => (prev === 'suit' ? 'rank' : 'suit'));
    playSound('card');
  };

  const handleSendChat = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!chatInput.trim()) return;
    dispatchAction({ type: 'SEND_CHAT', chatText: chatInput.trim() });
    setChatInput('');
  };

  const handleSendReaction = (emoji: string) => {
    dispatchAction({ type: 'SEND_CHAT', chatText: emoji, isReaction: true });
  };

  const copyRoomLink = () => {
    const inviteUrl =
      typeof window !== 'undefined' ? `${window.location.origin}/?join=${roomCode}` : roomCode;
    navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  const getSortedCards = (cards: Card[] = []) => {
    if (sortMode === 'rank') {
      return [...cards].sort((a, b) => b.value - a.value);
    }
    const suitOrder = { SPADES: 1, HEARTS: 2, CLUBS: 3, DIAMONDS: 4 };
    return [...cards].sort((a, b) => {
      if (suitOrder[a.suit] !== suitOrder[b.suit]) {
        return suitOrder[a.suit] - suitOrder[b.suit];
      }
      return b.value - a.value;
    });
  };

  const isMyTurn = gameState?.currentTurnPlayerId === playerId;
  const myPlayer = gameState?.players.find((p) => p.id === playerId);
  const isHost = myPlayer?.isHost || gameState?.players[0]?.id === playerId;

  const sortedHand = getSortedCards(gameState?.myCards || []);
  const cardCount = sortedHand.length;
  const selectedCard = sortedHand.find((c) => c.id === selectedCardId);

  const dynamicOverlapMargin =
    cardCount <= 1
      ? 0
      : fanDensity === 'wide'
      ? Math.min(-6, Math.max(-36, Math.floor(-8 - (cardCount - 3) * 2.1)))
      : Math.min(-14, Math.max(-56, Math.floor(-14 - (cardCount - 3) * 3.1)));

  const renderTurnOrderList = () => (
    <div className="space-y-1.5">
      <div className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 mb-1">
        Turn Order
      </div>
      {gameState?.players.map((p) => {
        const isCurrentTurn = gameState.currentTurnPlayerId === p.id;
        const isSelf = p.id === playerId;
        const isSafe = Boolean(
          gameState?.status !== 'waiting' &&
            (p.isSafe || (gameState?.status === 'in_progress' && (p.cardCount ?? 0) === 0 && !gameState?.isDealing))
        );

        return (
          <div
            key={p.id}
            className={`flex items-center gap-2 px-2.5 py-1.5 rounded-xl transition-all ${
              isSafe
                ? 'opacity-40 grayscale bg-black/20 border border-dashed border-slate-800'
                : isCurrentTurn
                ? 'bg-amber-500/20 border border-amber-400/60 shadow-sm'
                : isSelf
                ? 'bg-amber-500/10 border border-amber-400/35 text-amber-200'
                : 'bg-black/30 border border-white/10'
            }`}
          >
            {isCurrentTurn && !isSafe ? (
              <span className="w-2 h-2 rounded-full bg-amber-400 shrink-0" />
            ) : (
              <span className="w-2 shrink-0" />
            )}

            <img
              src={p.avatarUrl}
              alt={p.name}
              className="w-6 h-6 rounded-full object-cover border border-casino-gold/60 flex-shrink-0"
            />

            <div className="flex-1 min-w-0">
              <div className="text-[11px] font-semibold text-white truncate flex items-center justify-between gap-1">
                <span className="truncate">
                  {p.name} {isSelf && '(You)'}
                </span>
                {isSafe && (
                  <span className="text-[9px] text-emerald-300 font-bold bg-emerald-950 px-1.5 py-0.5 rounded inline-flex items-center gap-0.5 shrink-0">
                    <Shield className="w-2.5 h-2.5" />
                    SAFE
                  </span>
                )}
              </div>
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                {gameState?.status === 'waiting' ? (
                  <span>Ready</span>
                ) : isSafe ? (
                  <span>Out of round</span>
                ) : (
                  <span className="font-mono inline-flex items-center gap-1">
                    <Layers className="w-2.5 h-2.5 text-casino-gold/80" />
                    {p.cardCount} cards
                  </span>
                )}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  return (
    <div
      className={`h-[100dvh] max-h-[100dvh] w-full overflow-hidden bg-gradient-to-b ${theme.bgGradient} text-slate-100 flex flex-col justify-between select-none relative font-sans transition-colors duration-500`}
    >
      {/* Event Announcement Banner */}
      {activeEvent && activeEvent.isActive && (() => {
        const evtStyle = getEventBannerTheme(activeEvent.glowColor);
        return (
          <div className={`z-20 ${evtStyle.wrap} border-b px-3 py-1 flex items-center justify-center gap-2 text-[11px] backdrop-blur-md shrink-0`}>
            <Sparkles className={`w-3 h-3 shrink-0 ${evtStyle.accent}`} />
            <span className={`font-mono text-[9px] uppercase font-bold px-1.5 py-0.5 rounded shrink-0 ${evtStyle.badge}`}>
              {activeEvent.tag || 'EVENT'}
            </span>
            <span className="font-semibold truncate max-w-[160px] sm:max-w-none">{activeEvent.title}</span>
            <span className={`hidden md:inline truncate ${evtStyle.sub}`}>— {activeEvent.description}</span>
          </div>
        );
      })()}

      {/* TOP HEADER */}
      <header className="h-13 flex-shrink-0 z-30 px-2.5 sm:px-5 py-1.5 flex justify-between items-center border-b border-white/10 bg-black/60 backdrop-blur-md gap-1.5">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowMatchStatusMobile((prev) => !prev)}
            className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-xs font-semibold transition shrink-0 ${
              showMatchStatusMobile
                ? 'bg-amber-500/20 border-casino-gold text-amber-200'
                : 'bg-black/45 border-white/15 text-slate-200 hover:border-casino-gold/60'
            }`}
            title="Table Turn Order"
          >
            <Users className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden sm:inline font-display text-[11px]">Table</span>
            <span className="text-[10px] bg-casino-gold/20 text-casino-gold px-1.5 py-0.5 rounded-full font-mono font-bold">
              {gameState?.players?.length || 0}/{gameState?.maxPlayers || 4}
            </span>
          </button>

          <div className="hidden sm:flex items-center gap-2">
            <span className="font-display font-bold tracking-wider text-sm text-gold-gradient">
              BHABHI THOLA
            </span>
          </div>
        </div>

        {/* Center Room Pill & Round */}
        <div className="flex items-center gap-1.5 sm:gap-2.5">
          <div className="min-h-[34px] flex items-center gap-1.5 bg-black/50 border border-casino-gold/45 px-2.5 sm:px-3 py-1 rounded-xl text-xs">
            <span className="text-slate-400 text-[10px] hidden md:inline">Room</span>
            <span className="font-mono font-bold text-casino-gold tracking-widest text-xs sm:text-sm">
              {roomCode}
            </span>
            <button
              onClick={copyRoomLink}
              className="flex items-center gap-1 text-slate-300 hover:text-casino-gold transition text-[11px] font-medium"
              title="Copy Shareable Invite Link"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="hidden sm:inline text-emerald-300 font-semibold">Invite Copied</span>
                </>
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          </div>

          <div className="min-h-[34px] flex items-center px-2.5 sm:px-3 py-1 rounded-xl bg-black/50 border border-white/15 text-amber-200 font-mono font-semibold text-[11px] whitespace-nowrap">
            R{gameState?.roundNumber || 1}
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-1.5">
          {isHost && gameState?.status === 'waiting' && (
            <button
              onClick={handleStartGame}
              disabled={(gameState?.players.length || 0) < 2}
              className={`min-h-[36px] flex items-center gap-1 px-3 sm:px-3.5 py-1 rounded-xl font-bold uppercase tracking-wider text-xs transition shrink-0 ${
                (gameState?.players.length || 0) >= 2
                  ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 hover:brightness-110 shadow-gold'
                  : 'bg-slate-800 text-slate-500 cursor-not-allowed border border-slate-700'
              }`}
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              <span className="hidden sm:inline">
                {(gameState?.players.length || 0) >= 2 ? t.dealCards : `${gameState?.players.length || 1}/2+`}
              </span>
            </button>
          )}

          {isHost && (gameState?.players.length || 0) < (gameState?.maxPlayers || 4) && gameState?.status === 'waiting' && (
            <button
              onClick={() => dispatchAction({ type: 'ADD_BOT' })}
              className="hidden md:flex min-h-[36px] items-center gap-1 bg-black/50 hover:bg-black/70 border border-casino-gold/45 px-2.5 py-1 rounded-xl text-amber-200 text-xs font-semibold transition shrink-0"
            >
              <Bot className="w-3.5 h-3.5 text-casino-gold" />
              <span>+ Bot</span>
            </button>
          )}

          <button
            onClick={() => setSoundEnabled((prev) => !prev)}
            className="w-9 h-9 rounded-xl bg-black/45 hover:bg-black/70 border border-white/15 flex items-center justify-center text-casino-gold transition shrink-0"
            title="Toggle Sound"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            onClick={() => setShowAppearance(true)}
            className="hidden sm:flex min-h-[36px] items-center gap-1 px-2.5 py-1 rounded-xl border border-white/15 bg-black/45 hover:border-casino-gold/60 text-casino-gold text-xs font-semibold transition shrink-0"
            title="Table Cloth & Deck Art"
          >
            <Palette className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Style</span>
          </button>

          <button
            onClick={() => setShowLeaderboard(true)}
            className="hidden sm:flex min-h-[36px] items-center gap-1 px-2.5 py-1 rounded-xl border border-white/15 bg-black/45 hover:border-casino-gold/60 text-casino-gold text-xs font-semibold transition shrink-0"
            title="Parlor Standings"
          >
            <Trophy className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Standings</span>
          </button>

          <button
            onClick={() => setShowRules(true)}
            className="min-h-[36px] flex items-center gap-1 px-2.5 py-1 rounded-xl border border-white/15 bg-black/45 hover:border-casino-gold/60 text-casino-gold text-xs font-semibold transition shrink-0"
            title="Rules & Tutorial"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Rules</span>
          </button>

          <button
            onClick={() => setShowProfileModal(true)}
            className="hidden sm:flex min-h-[36px] items-center gap-1.5 px-2.5 py-1 rounded-xl border border-white/15 bg-black/45 hover:border-casino-gold/60 transition text-xs font-semibold shrink-0"
            title="Profile & Account"
          >
            <img
              src={myPlayer?.avatarUrl || playerAvatar || '/avatars/male_m1.jpg'}
              alt="Me"
              className="w-5 h-5 rounded-full object-cover ring-1 ring-casino-gold"
            />
            <span className="text-slate-100 max-w-[64px] truncate hidden md:inline">
              {myPlayer?.name || playerName}
            </span>
          </button>

          <button
            onClick={() => setShowChatMobile((prev) => !prev)}
            className={`relative min-h-[36px] flex items-center gap-1 px-2.5 py-1 rounded-xl border text-xs font-semibold transition shrink-0 ${
              showChatMobile
                ? 'bg-amber-500/20 border-casino-gold text-amber-200'
                : 'bg-black/45 border-white/15 text-slate-200 hover:border-casino-gold/60'
            }`}
            title="Table Chat"
          >
            <MessageSquare className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden sm:inline">{t.chat}</span>
            {unreadChatCount > 0 && !showChatMobile && (
              <span className="absolute -top-1.5 -right-1.5 bg-red-600 text-white text-[9px] font-bold rounded-full h-4 min-w-[16px] px-1 flex items-center justify-center border border-red-300">
                {unreadChatCount}
              </span>
            )}
          </button>

          <button
            onClick={onLeave}
            className="min-h-[36px] flex items-center gap-1 bg-red-900/80 hover:bg-red-800 border border-red-500/50 text-white font-semibold px-2.5 py-1 rounded-xl text-xs transition shrink-0"
            title="Leave Table"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </header>

      {/* Error Toast */}
      {errorMsg && (
        <div className="absolute top-16 left-1/2 -translate-x-1/2 z-50 bg-red-950/95 border border-red-500 text-red-100 px-5 py-2 rounded-xl text-xs shadow-2xl backdrop-blur font-medium">
          {errorMsg}
        </div>
      )}

      {/* Thola Notification Banner */}
      {tholaNotification && (
        <div className="absolute top-20 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-red-900 via-red-800 to-amber-900 border border-amber-300 text-white font-display px-5 py-2.5 rounded-2xl shadow-gold-lg flex items-center gap-3">
          <Flame className="w-6 h-6 text-amber-300" />
          <div>
            <div className="text-sm sm:text-base font-bold uppercase tracking-widest text-amber-200">
              THOLA PENALTY
            </div>
            <div className="text-xs font-sans text-white">
              <strong>{tholaNotification.name}</strong> picked up {tholaNotification.count} penalty cards.
            </div>
          </div>
        </div>
      )}

      {/* MAIN 3-COLUMN STAGE */}
      <div className="flex-1 min-h-0 flex overflow-hidden p-1.5 sm:p-3 gap-2 sm:gap-3 relative">
        {/* MOBILE LEFT DRAWER */}
        {showMatchStatusMobile && (
          <div
            className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-start"
            onClick={() => setShowMatchStatusMobile(false)}
          >
            <div
              className="w-72 max-w-[85vw] h-full bg-[#09110d] border-r border-casino-gold/40 p-4 shadow-2xl flex flex-col justify-between overflow-y-auto"
              onClick={(e) => e.stopPropagation()}
            >
              <div>
                <div className="flex justify-between items-center mb-3 pb-2 border-b border-white/10">
                  <div className="flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-casino-gold" />
                    <h3 className="text-xs font-bold text-gold-gradient uppercase tracking-wider">
                      Table Turn Order
                    </h3>
                  </div>
                  <button
                    onClick={() => setShowMatchStatusMobile(false)}
                    className="text-slate-400 hover:text-white p-1 rounded-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {renderTurnOrderList()}

                <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-3 gap-1.5">
                  <button
                    onClick={() => {
                      setShowMatchStatusMobile(false);
                      setShowAppearance(true);
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl border border-amber-400/35 bg-black/50 hover:bg-amber-500/15 text-amber-200 text-[11px] font-semibold transition"
                  >
                    <Palette className="w-3.5 h-3.5" />
                    <span>Style</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMatchStatusMobile(false);
                      setShowLeaderboard(true);
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl border border-casino-gold/35 bg-black/50 hover:bg-amber-500/15 text-casino-gold text-[11px] font-semibold transition"
                  >
                    <Trophy className="w-3.5 h-3.5" />
                    <span>Ranks</span>
                  </button>
                  <button
                    onClick={() => {
                      setShowMatchStatusMobile(false);
                      setShowTutorial(true);
                    }}
                    className="flex items-center justify-center gap-1 px-2 py-2 rounded-xl border border-emerald-400/35 bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-200 text-[11px] font-semibold transition"
                  >
                    <GraduationCap className="w-3.5 h-3.5" />
                    <span>Guide</span>
                  </button>
                </div>
              </div>

              <div className="text-[10px] text-slate-400 pt-3 border-t border-white/10 flex justify-between font-mono">
                <span>ROOM {roomCode}</span>
                <span className="text-emerald-400 uppercase">
                  {gameState?.status || 'waiting'}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* DESKTOP LEFT SIDEBAR */}
        <aside className="hidden lg:flex w-52 xl:w-56 flex-shrink-0 bg-black/45 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 flex-col justify-between shadow-2xl">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-xs font-bold text-gold-gradient uppercase tracking-wider">
                Match Status
              </h3>
              <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-emerald-300 border border-white/10">
                {gameState?.status === 'in_progress'
                  ? 'Live'
                  : gameState?.status === 'game_over'
                  ? 'Ended'
                  : 'Waiting'}
              </span>
            </div>

            {renderTurnOrderList()}
          </div>

          <div className="text-[10px] text-slate-400 pt-2.5 border-t border-white/10 flex justify-between font-mono">
            <span>ROOM {roomCode}</span>
            <span>{gameState?.deckType === 'double' ? '104 CARDS' : '52 CARDS'}</span>
          </div>
        </aside>

        {/* CENTER FELT TABLE & HAND */}
        <main
          onClick={(e) => {
            const target = e.target as HTMLElement;
            if (!target.closest('[data-card-item]') && !target.closest('[data-action-btn]')) {
              if (selectedCardId) {
                playSound('card');
                setSelectedCardId(null);
              }
            }
          }}
          className="flex-1 min-h-0 flex flex-col justify-between items-center relative overflow-visible px-2 sm:px-4 pt-4 sm:pt-6 pb-1"
        >
          <div className="relative w-full max-w-[560px] md:max-w-[660px] lg:max-w-[740px] xl:max-w-[800px] h-[34vh] sm:h-[41vh] my-auto flex items-center justify-center">
            {/* Outer Carved Wood & Padded Bolster Rail */}
            <div
              className="w-full h-full rounded-[150px] sm:rounded-[200px] p-2.5 sm:p-3.5 border-2 relative flex items-center justify-center transition-all duration-500"
              style={{
                background: theme.railStyle,
                borderColor: theme.railBorder,
                boxShadow:
                  animationSettings.ambientGlow === 'cinematic'
                    ? `inset 0 2px 6px rgba(255,255,255,0.22), inset 0 -8px 16px rgba(0,0,0,0.85), ${theme.glowShadow}`
                    : 'inset 0 2px 6px rgba(255,255,255,0.2), inset 0 -8px 16px rgba(0,0,0,0.85), 0 28px 70px rgba(0,0,0,0.9)',
              }}
            >
              {/* Rail Specular Leather Edge & Brass Studs */}
              <div className="absolute inset-1 rounded-[145px] sm:rounded-[194px] border border-white/10 pointer-events-none" />

              {/* Inner Champagne Gold Inlay Trim */}
              <div
                className="w-full h-full rounded-[138px] sm:rounded-[186px] p-[4px] sm:p-[5px] shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)] flex items-center justify-center transition-all duration-500"
                style={{ background: theme.goldTrim }}
              >
                {/* Woven Baize Playing Felt */}
                <div
                  className="w-full h-full rounded-[132px] sm:rounded-[180px] relative flex items-center justify-center overflow-hidden border border-black/60 shadow-[inset_0_0_65px_rgba(0,0,0,0.8)] transition-all duration-500"
                  style={{ background: theme.feltStyle }}
                >
                  {/* Overhead Table Spotlight Falloff */}
                  <div
                    className="absolute inset-0 pointer-events-none transition-opacity duration-500"
                    style={{
                      background:
                        animationSettings.ambientGlow === 'cinematic'
                          ? 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.14) 0%, transparent 58%, rgba(0,0,0,0.42) 100%)'
                          : animationSettings.ambientGlow === 'subtle'
                          ? 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.03) 0%, transparent 58%, rgba(0,0,0,0.28) 100%)'
                          : 'radial-gradient(ellipse at 50% 42%, rgba(255,255,255,0.08) 0%, transparent 58%, rgba(0,0,0,0.35) 100%)',
                    }}
                  />

                  {/* Baize Micro-Weave Texture */}
                  <div
                    className="absolute inset-0 pointer-events-none opacity-[0.06]"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(45deg, #ffffff 0, #ffffff 1px, transparent 1px, transparent 3px), repeating-linear-gradient(-45deg, #000000 0, #000000 1px, transparent 1px, transparent 3px)',
                    }}
                  />

                  {/* Silkscreened Parlor Markings */}
                  {animationSettings.feltMarkingStyle !== 'clean' && (
                    <>
                      <div
                        className="absolute inset-3.5 sm:inset-6 rounded-[115px] sm:rounded-[155px] border pointer-events-none"
                        style={{ borderColor: `${theme.accentColor}48` }}
                      />
                      <div
                        className={`absolute inset-5 sm:inset-8 rounded-[105px] sm:rounded-[142px] border pointer-events-none ${
                          animationSettings.feltMarkingStyle === 'ornate' ? 'border-double opacity-75' : 'border-dashed opacity-45'
                        }`}
                        style={{ borderColor: `${theme.accentColor}55` }}
                      />
                    </>
                  )}

                  {animationSettings.feltMarkingStyle === 'ornate' && (
                    <div
                      className="hidden sm:flex absolute inset-x-14 top-1/2 -translate-y-1/2 justify-between items-center pointer-events-none opacity-20 select-none"
                      style={{ color: theme.accentColor }}
                    >
                      <span className="text-lg font-display">♠</span>
                      <span className="text-lg font-display">♦</span>
                    </div>
                  )}

                  {/* Silkscreened Felt Parlor Banner */}
                  {animationSettings.feltMarkingStyle !== 'clean' && (
                    <div className="absolute top-[11%] left-1/2 -translate-x-1/2 pointer-events-none text-center opacity-40 select-none">
                      <span
                        className="text-[8px] sm:text-[10px] font-display uppercase tracking-[0.34em] font-bold whitespace-nowrap"
                        style={{ color: theme.accentColor }}
                      >
                        {animationSettings.parlorLabel || 'BHABHI THOLA · GRAND PARLOR'}
                      </span>
                    </div>
                  )}

                  <DealerMachine
                    isDealing={Boolean(gameState?.isDealing)}
                    deckType={gameState?.deckType || 'single'}
                    soundEnabled={soundEnabled}
                    soundPack={animationSettings.soundPack}
                    dealStyle={animationSettings.dealStyle}
                  />

                  {/* Center Trick Stage + Stacked Discard Deck */}
                  <div className="relative flex items-center justify-center gap-4 sm:gap-7 z-10 px-4">
                    <div className="flex flex-col items-center justify-center">
                      {gameState?.status === 'in_progress' && (
                        <div className="mb-2 px-3 py-0.5 rounded-full bg-black/75 border border-casino-gold/45 text-[10px] sm:text-[11px] font-medium text-amber-100 flex items-center gap-1.5 shadow-lg">
                          {gameState.suitLed ? (
                            <>
                              <OrnateSuitSvg
                                suit={gameState.suitLed}
                                deckStyle={cardDesign.deckStyle}
                                fourColorSuits={Boolean(cardDesign?.fourColorSuits)}
                                className="w-3 h-3"
                              />
                              <span className="font-mono uppercase tracking-wider">
                                Led: {gameState.suitLed}
                              </span>
                            </>
                          ) : (
                            <span className="font-mono uppercase tracking-wider">
                              {gameState.isFirstTrickOfGame ? 'Open with A♠' : 'Open Lead'}
                            </span>
                          )}
                        </div>
                      )}

                      <div className="min-h-[78px] sm:min-h-[104px] flex items-center justify-center -space-x-2 sm:-space-x-3">
                        {gameState?.currentTrick && gameState.currentTrick.length > 0 ? (
                          gameState.currentTrick.map((played, idx) => {
                            const isHighlighted =
                              played.card.id === gameState?.trickResultBanner?.winningCardId;
                            const landingClass =
                              animationSettings.cardLanding === 'spring-bounce'
                                ? 'animate-land-bounce'
                                : animationSettings.cardLanding === 'flat-snap'
                                ? 'animate-land-snap'
                                : 'animate-land-perspective';

                            return (
                              <div
                                key={played.card.id || idx}
                                className="flex flex-col items-center transition-transform duration-200"
                                style={{
                                  transform: `rotate(${(idx - (gameState.currentTrick.length - 1) / 2) * 5.5}deg)`,
                                  zIndex: isHighlighted ? 25 : idx + 1,
                                }}
                              >
                                <div
                                  className={`transition-transform duration-200 ${landingClass} ${
                                    isHighlighted ? '-translate-y-2 scale-105' : ''
                                  }`}
                                >
                                  <CardView
                                    card={played.card}
                                    size="sm"
                                    isTableCard={true}
                                    className={`sm:w-[70px] sm:h-[98px] ${
                                      isHighlighted ? 'ring-2 ring-amber-300' : ''
                                    }`}
                                  />
                                </div>
                                <span className="mt-1 px-1.5 py-0.5 rounded bg-black/80 text-[9px] font-semibold text-amber-100 truncate max-w-[68px] text-center pointer-events-none shadow">
                                  {played.playerName}
                                </span>
                              </div>
                            );
                          })
                        ) : (
                          <div
                            className="w-16 h-[86px] sm:w-[74px] sm:h-[104px] rounded-xl border border-dashed flex flex-col items-center justify-center bg-black/15"
                            style={{
                              borderColor: `${theme.accentColor}50`,
                              color: `${theme.accentColor}95`,
                            }}
                          >
                            <OrnateSuitSvg
                              suit="SPADES"
                              deckStyle={cardDesign.deckStyle}
                              fourColorSuits={Boolean(cardDesign?.fourColorSuits)}
                              className="w-6 h-7 opacity-80"
                            />
                            <span className="text-[9px] uppercase tracking-[0.2em] mt-1 font-display">
                              Pot
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Stacked Discard Deck Shoe */}
                    {(gameState?.discardPileCount || 0) > 0 && (
                      <div
                        className="hidden sm:flex flex-col items-center justify-center shrink-0"
                        title="Cleared cards in discard pile"
                      >
                        <div className="relative w-7 h-10">
                          <div className="absolute -top-1 -left-1 opacity-75">
                            <CardView isFaceDown size="xs" />
                          </div>
                          <div className="absolute -top-0.5 -left-0.5 opacity-90">
                            <CardView isFaceDown size="xs" />
                          </div>
                          <div className="relative">
                            <CardView isFaceDown size="xs" />
                          </div>
                        </div>
                        <span className="mt-1.5 text-[10px] font-mono tabular-nums font-bold text-amber-200 bg-black/75 border border-casino-gold/40 px-1.5 py-0.5 rounded">
                          {gameState?.discardPileCount}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Seating Ring */}
              {Array.from({ length: gameState?.maxPlayers || 4 }).map((_, seatIdx) => {
                const maxSeats = gameState?.maxPlayers || 4;
                const mySeat = myPlayer?.seat ?? 0;
                const offset = (seatIdx - mySeat + maxSeats) % maxSeats;
                const coords = getSeatCoordinates(maxSeats, offset);
                const seatedPlayer = gameState?.players.find((p) => p.seat === seatIdx);

                return (
                  <div
                    key={seatIdx}
                    className="absolute z-20 pointer-events-auto"
                    style={{
                      left: coords.left,
                      right: coords.right,
                      top: coords.top,
                      bottom: coords.bottom,
                      transform: coords.transform,
                    }}
                  >
                    {seatedPlayer ? (
                      <PlayerSeatBadge
                        player={seatedPlayer}
                        isTurn={gameState?.currentTurnPlayerId === seatedPlayer.id}
                        isSelf={seatedPlayer.id === playerId}
                        isBhabhi={Boolean(
                          gameState?.status === 'game_over' &&
                            (seatedPlayer.isBhabhi || seatedPlayer.id === gameState?.bhabhiPlayerId)
                        )}
                        isPrevBhabhi={Boolean(
                          gameState?.status !== 'game_over' &&
                            gameState?.lastRoundBhabhiId === seatedPlayer.id
                        )}
                        turnSeconds={turnCountdown}
                        turnSecondsLimit={gameState?.turnSecondsLimit ?? 15}
                        gameStatus={gameState?.status}
                      />
                    ) : gameState?.status === 'waiting' ? (
                      isHost ? (
                        <EmptySeatPlaceholder onAddBot={() => dispatchAction({ type: 'ADD_BOT' })} />
                      ) : (
                        <EmptySeatWaiting />
                      )
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>

          {/* BOTTOM FAN HAND & CONTROLS */}
          <div className="w-full max-w-4xl flex-shrink-0 flex flex-col items-center z-20 pb-2">
            {/* Waiting Room Host Pacing & Bot AI Bar */}
            {gameState?.status === 'waiting' && (
              <div className="mb-2 flex flex-wrap items-center justify-center gap-2 px-3 py-1.5 rounded-2xl bg-black/60 border border-casino-gold/30 backdrop-blur-md text-[11px]">
                <div className="flex items-center gap-1">
                  <span className="text-slate-400 font-medium">AI:</span>
                  {(['novice', 'pro', 'shark'] as BotDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      disabled={!isHost}
                      onClick={() => dispatchAction({ type: 'SET_TABLE_OPTIONS', botDifficulty: diff })}
                      className={`px-2 py-0.5 rounded-lg capitalize font-semibold transition ${
                        (gameState.botDifficulty || 'pro') === diff
                          ? 'bg-casino-gold text-slate-950'
                          : isHost
                          ? 'text-slate-300 hover:bg-white/10'
                          : 'text-slate-500 cursor-default'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>

                <span className="text-white/15">|</span>

                <div className="flex items-center gap-1">
                  <span className="text-slate-400 font-medium">Pace:</span>
                  {(['fast', 'normal', 'relaxed'] as BotSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      disabled={!isHost}
                      onClick={() => dispatchAction({ type: 'SET_TABLE_OPTIONS', botSpeed: spd })}
                      className={`px-2 py-0.5 rounded-lg capitalize font-semibold transition ${
                        (gameState.botSpeed || 'normal') === spd
                          ? 'bg-emerald-500 text-slate-950'
                          : isHost
                          ? 'text-slate-300 hover:bg-white/10'
                          : 'text-slate-500 cursor-default'
                      }`}
                    >
                      {spd}
                    </button>
                  ))}
                </div>

                <span className="text-white/15">|</span>

                <div className="flex items-center gap-1">
                  <span className="text-slate-400 font-medium">Timer:</span>
                  {[
                    { label: '15s', val: 15 },
                    { label: '30s', val: 30 },
                    { label: 'Off', val: 0 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      disabled={!isHost}
                      onClick={() =>
                        dispatchAction({ type: 'SET_TABLE_OPTIONS', turnSecondsLimit: opt.val })
                      }
                      className={`px-2 py-0.5 rounded-lg font-mono font-semibold transition ${
                        (gameState.turnSecondsLimit ?? 15) === opt.val
                          ? 'bg-amber-400 text-slate-950'
                          : isHost
                          ? 'text-slate-300 hover:bg-white/10'
                          : 'text-slate-500 cursor-default'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {gameState?.status === 'in_progress' && (
              <div className="flex flex-col items-center justify-center -mb-2 z-30 pointer-events-none gap-1">
                {gameState?.trickResolving ? (
                  <div
                    className={`px-4 sm:px-6 py-1.5 rounded-full border text-xs sm:text-sm font-bold flex items-center gap-2 shadow-xl backdrop-blur-md ${
                      gameState?.trickResultBanner?.type === 'thola'
                        ? 'bg-red-950/95 border-red-500 text-amber-200'
                        : 'bg-emerald-950/95 border-amber-400 text-amber-200'
                    }`}
                  >
                    <span>{gameState?.trickResultBanner?.text || 'Resolving trick...'}</span>
                  </div>
                ) : isMyTurn ? (
                  <>
                    <div className="px-4 py-1 rounded-full bg-amber-500/25 border border-amber-400/80 text-amber-100 text-xs font-semibold flex items-center gap-2 shadow-gold backdrop-blur-md">
                      <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                      {gameState?.isFirstTrickOfGame && !gameState?.suitLed ? (
                        <span>Lead with Ace of Spades (A♠)</span>
                      ) : (
                        <span>Your Turn — Tap or double-click a card</span>
                      )}
                      {(gameState?.turnSecondsLimit ?? 15) > 0 && (
                        <span className="font-mono font-bold text-amber-200 bg-black/50 px-1.5 py-0.5 rounded border border-amber-500/40 text-[10px] inline-flex items-center gap-1 tabular-nums">
                          <Clock className="w-2.5 h-2.5" />
                          {turnCountdown}s
                        </span>
                      )}
                    </div>

                    {!gameState?.isDealing && (
                      <div className="text-[11px] font-medium text-amber-100/90 bg-black/65 px-3 py-0.5 rounded-full border border-white/10">
                        {(() => {
                          const myCards = gameState?.myCards || [];
                          if (gameState.isFirstTrickOfGame && !gameState.suitLed) {
                            return 'Opening rule: play the Ace of Spades (A♠).';
                          }
                          if (!gameState.suitLed) {
                            return 'You lead this trick — play any card to set the suit.';
                          }
                          const hasSuit = myCards.some((c) => c.suit === gameState.suitLed);
                          if (gameState.isFirstTrickOfGame) {
                            return hasSuit
                              ? `Trick 1 safe: follow ${SUIT_SYMBOLS[gameState.suitLed]} ${gameState.suitLed}.`
                              : 'Trick 1 safe: void in Spades — discard any card with zero Thola.';
                          }
                          if (hasSuit) {
                            return `Follow ${SUIT_SYMBOLS[gameState.suitLed]} ${gameState.suitLed} — non-matching cards are dimmed.`;
                          }
                          return `Void in ${SUIT_SYMBOLS[gameState.suitLed]}! Playing any card drops a Thola — dump a high card.`;
                        })()}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="px-3.5 py-1 rounded-full bg-black/65 border border-white/15 text-slate-300 text-[11px] flex items-center gap-2 shadow">
                    <span>
                      Waiting for{' '}
                      <strong className="text-casino-gold">
                        {gameState?.players.find((p) => p.id === gameState.currentTurnPlayerId)?.name || 'Player'}
                      </strong>
                    </span>
                    {(gameState?.turnSecondsLimit ?? 15) > 0 && (
                      <span className="font-mono font-bold text-slate-400 text-[10px] inline-flex items-center gap-1 tabular-nums">
                        <Clock className="w-2.5 h-2.5" />
                        {turnCountdown}s
                      </span>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Curved Card Fan */}
            <div className="w-full flex items-end justify-center overflow-visible pt-8 pb-3 min-h-[120px] sm:min-h-[140px]">
              {sortedHand.length > 0 ? (
                sortedHand.map((card, idx) => {
                  const isSelected = selectedCardId === card.id;
                  const hasSuitLed = Boolean(
                    gameState?.suitLed && gameState?.myCards?.some((c) => c.suit === gameState.suitLed)
                  );
                  const matchesSuit = gameState?.suitLed ? card.suit === gameState.suitLed : true;
                  const canFollow = hasSuitLed ? matchesSuit : true;
                  const firstMoveValid =
                    !gameState?.isFirstTrickOfGame ||
                    Boolean(gameState?.suitLed) ||
                    (card.suit === 'SPADES' && card.rank === 'A');

                  const isPlayable = Boolean(
                    isMyTurn &&
                      gameState?.status === 'in_progress' &&
                      !gameState?.isDealing &&
                      !gameState?.trickResolving &&
                      canFollow &&
                      firstMoveValid
                  );
                  const isDimmed = Boolean(
                    isMyTurn &&
                      gameState?.status === 'in_progress' &&
                      !gameState?.isDealing &&
                      !gameState?.trickResolving &&
                      !isPlayable
                  );

                  const centerIdx = (cardCount - 1) / 2;
                  const offset = idx - centerIdx;
                  const angle = cardCount > 1 ? (offset / Math.max(1, centerIdx)) * 8.5 : 0;
                  const yDrop = cardCount > 1 ? Math.pow(offset / Math.max(1, centerIdx), 2) * 12 : 0;

                  return (
                    <div
                      key={card.id}
                      data-card-item="true"
                      onTouchStart={(e) => handleCardTouchStart(card, e)}
                      onTouchEnd={(e) => handleCardTouchEnd(card, isPlayable, e)}
                      style={{
                        marginLeft: idx === 0 ? 0 : `${dynamicOverlapMargin}px`,
                        transform: isSelected
                          ? 'translate3d(0, -32px, 0) scale(1.05) rotate(0deg)'
                          : `translate3d(0, ${yDrop}px, 0) rotate(${angle}deg)`,
                        transformOrigin: 'bottom center',
                        zIndex: isSelected ? 40 : idx + 1,
                      }}
                      className={`transition-all duration-200 flex-shrink-0 ${
                        isDimmed
                          ? 'cursor-not-allowed'
                          : 'hover:-translate-y-4 hover:z-30 cursor-pointer'
                      }`}
                    >
                      <CardView
                        card={card}
                        isPlayable={isPlayable}
                        isDimmed={isDimmed}
                        isSelected={isSelected}
                        size="md"
                        onDoubleClick={() => handleCardDoubleClick(card, isPlayable)}
                        onClick={() => {
                          if (!touchedRecentlyRef.current) {
                            handleCardClick(card, isPlayable);
                          }
                        }}
                      />
                    </div>
                  );
                })
              ) : (
                <div className="text-xs text-slate-400 py-3 font-medium">
                  {gameState?.status === 'waiting'
                    ? 'Waiting for the host to deal.'
                    : myPlayer?.isSafe
                    ? 'You cleared your hand and are SAFE.'
                    : 'No cards remaining in hand.'}
                </div>
              )}
            </div>

            {/* Action Controls */}
            <div className="flex items-center justify-center gap-2 sm:gap-3 mt-1 flex-wrap sm:flex-nowrap" data-action-btn="true">
              <button
                onClick={handlePlaySelectedCard}
                disabled={!isMyTurn || gameState?.status !== 'in_progress' || Boolean(gameState?.trickResolving)}
                className={`min-h-[40px] flex items-center gap-1.5 px-5 sm:px-8 py-2 rounded-full font-bold uppercase tracking-wider text-xs sm:text-sm transition-all duration-200 ${
                  isMyTurn && gameState?.status === 'in_progress' && !gameState?.trickResolving
                    ? selectedCardId
                      ? 'bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 hover:brightness-110 shadow-gold'
                      : 'bg-amber-500/20 text-amber-200 border border-amber-400/50 hover:bg-amber-500/30'
                    : 'bg-white/5 text-slate-500 cursor-not-allowed border border-white/10'
                }`}
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>
                  {gameState?.trickResolving
                    ? t.resolvingTrick
                    : selectedCard
                    ? `Play ${selectedCard.rank}${SUIT_SYMBOLS[selectedCard.suit]}`
                    : t.playCard}
                </span>
              </button>

              {selectedCardId && (
                <button
                  type="button"
                  onClick={() => {
                    playSound('card');
                    setSelectedCardId(null);
                  }}
                  className="min-h-[40px] flex items-center gap-1 px-4 py-2 rounded-full bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-200 font-semibold text-xs transition"
                >
                  <X className="w-3.5 h-3.5 text-red-400" />
                  <span>Deselect</span>
                </button>
              )}

              <button
                onClick={handleToggleSort}
                className="min-h-[40px] flex items-center gap-1.5 px-4 sm:px-5 py-2 rounded-full bg-black/55 hover:bg-black/75 border border-casino-gold/50 text-casino-gold font-semibold text-xs transition whitespace-nowrap"
              >
                <ArrowLeftRight className="w-3.5 h-3.5" />
                <span>{t.sortHand}</span>
              </button>
            </div>
          </div>
        </main>

        {/* MOBILE CHAT DRAWER */}
        {showChatMobile && (
          <div
            className="lg:hidden fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex justify-end"
            onClick={() => setShowChatMobile(false)}
          >
            <div
              className="w-80 max-w-[90vw] h-full bg-[#09110d] border-l border-casino-gold/40 p-3.5 shadow-2xl flex flex-col justify-between overflow-hidden"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex justify-between items-center pb-2 border-b border-white/10 flex-shrink-0">
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="w-4 h-4 text-casino-gold" />
                  <h3 className="text-xs font-bold text-white">Table Chat</h3>
                </div>
                <button
                  onClick={() => setShowChatMobile(false)}
                  className="text-slate-400 hover:text-white p-1 rounded-lg"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div
                ref={mobileChatScrollRef}
                className="flex-1 min-h-0 space-y-2.5 overflow-y-auto py-2.5 pr-1 text-xs"
              >
                {gameState?.chatMessages?.map((msg) => {
                  const isSelf = msg.playerId === playerId;
                  return (
                    <div key={msg.id} className={`flex gap-2 ${isSelf ? 'flex-row-reverse' : 'flex-row'}`}>
                      <img
                        src={msg.playerAvatar}
                        alt={msg.playerName}
                        className="w-6 h-6 rounded-full object-cover border border-casino-gold/40 flex-shrink-0"
                      />
                      <div
                        className={`max-w-[78%] rounded-xl p-2 ${
                          isSelf
                            ? 'bg-amber-500/20 border border-amber-400/45 text-amber-100 rounded-tr-none'
                            : 'bg-black/50 border border-white/10 text-slate-200 rounded-tl-none'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-0.5">
                          <span className="font-bold text-[10px] text-casino-gold truncate">{msg.playerName}</span>
                          <span className="text-[9px] text-slate-400">{msg.timestamp}</span>
                        </div>
                        <p className="text-xs leading-snug">{msg.text}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-2 border-t border-white/10 flex-shrink-0">
                <div className="flex justify-between items-center px-1 mb-2">
                  {['GG', 'Well Played', 'Thola!', 'Nice!'].map((phrase) => (
                    <button
                      key={phrase}
                      onClick={() => handleSendReaction(phrase)}
                      className="px-2 py-1 rounded-lg bg-black/45 hover:bg-casino-gold/20 border border-white/10 text-[10px] text-amber-200 font-semibold transition"
                    >
                      {phrase}
                    </button>
                  ))}
                </div>

                <form onSubmit={handleSendChat} className="flex gap-1.5">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder="Message table..."
                    maxLength={80}
                    className="flex-1 bg-black/60 border border-white/15 focus:border-casino-gold rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="w-9 h-9 rounded-xl bg-casino-gold text-slate-950 flex items-center justify-center hover:brightness-110 flex-shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* DESKTOP RIGHT PANEL: CHAT */}
        <aside className="hidden lg:flex w-60 xl:w-72 flex-shrink-0 bg-black/45 backdrop-blur-md border border-white/10 rounded-2xl p-3.5 flex-col justify-between shadow-2xl">
          <div className="flex justify-between items-center pb-2 border-b border-white/10 flex-shrink-0">
            <div className="flex items-center gap-1.5">
              <MessageSquare className="w-4 h-4 text-casino-gold" />
              <h3 className="text-xs font-bold text-white uppercase tracking-wider">Table Chat</h3>
            </div>
          </div>

          <div
            ref={desktopChatScrollRef}
            className="flex-1 min-h-0 space-y-2.5 overflow-y-auto py-2.5 pr-1 text-xs"
          >
            {gameState?.chatMessages?.map((msg) => {
              const isSelf = msg.playerId === playerId;
              return (
                <div key={msg.id} className={`flex gap-2 ${isSelf ? 'flex-row-reverse' : 'flex-row'}`}>
                  <img
                    src={msg.playerAvatar}
                    alt={msg.playerName}
                    className="w-6 h-6 rounded-full object-cover border border-casino-gold/40 flex-shrink-0"
                  />
                  <div
                    className={`max-w-[78%] rounded-xl p-2 ${
                      isSelf
                        ? 'bg-amber-500/20 border border-amber-400/45 text-amber-100 rounded-tr-none'
                        : 'bg-black/50 border border-white/10 text-slate-200 rounded-tl-none'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-0.5">
                      <span className="font-bold text-[10px] text-casino-gold truncate">{msg.playerName}</span>
                      <span className="text-[9px] text-slate-400">{msg.timestamp}</span>
                    </div>
                    <p className="text-xs leading-snug">{msg.text}</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex-shrink-0">
            <div className="flex justify-between items-center gap-1 mb-2">
              {['GG', 'Well Played', 'Thola!', 'Nice!'].map((phrase) => (
                <button
                  key={phrase}
                  onClick={() => handleSendReaction(phrase)}
                  className="px-2 py-1 rounded-lg bg-black/45 hover:bg-casino-gold/20 border border-white/10 text-[10px] text-amber-200 font-semibold transition"
                >
                  {phrase}
                </button>
              ))}
            </div>

            <form onSubmit={handleSendChat} className="flex gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Message table..."
                maxLength={80}
                className="flex-1 bg-black/60 border border-white/15 focus:border-casino-gold rounded-xl px-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
              />
              <button
                type="submit"
                className="w-9 h-9 rounded-xl bg-casino-gold text-slate-950 flex items-center justify-center hover:brightness-110 flex-shrink-0"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </aside>
      </div>

      {/* GAME OVER MODAL */}
      {gameState && (
        <GameOverModal
          isOpen={gameState.status === 'game_over'}
          gameState={gameState}
          playerId={playerId}
          isHost={Boolean(isHost)}
          onNextRound={() => dispatchAction({ type: 'START_NEXT_ROUND' })}
          onSetDeckType={(deckType) => dispatchAction({ type: 'SET_DECK_TYPE', deckType })}
          onLeave={onLeave}
          onOpenAuthModal={() => setShowProfileModal(true)}
          onToggleRematchReady={() => dispatchAction({ type: 'TOGGLE_REMATCH_READY' })}
          onOpenLeaderboard={() => setShowLeaderboard(true)}
        />
      )}

      {/* PROFILE MODAL */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => setShowProfileModal(false)}
        onProfileUpdated={(profile: UserProfile) => {
          onIdentityChange?.(profile.id || playerId, profile.alias, profile.avatarUrl);
          dispatchAction({
            type: 'UPDATE_PROFILE',
            playerName: profile.alias,
            playerAvatar: profile.avatarUrl,
          });
        }}
        onLoggedOut={async () => {
          await onLogout?.();
        }}
        currentProfile={{
          alias: myPlayer?.name || playerName,
          avatarUrl: myPlayer?.avatarUrl || playerAvatar,
        }}
      />

      {/* LEADERBOARD MODAL */}
      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentPlayerId={playerId}
      />

      {/* 30S TUTORIAL MODAL */}
      <TutorialModal
        isOpen={showTutorial}
        onClose={() => setShowTutorial(false)}
        soundEnabled={soundEnabled}
      />

      {/* TABLE & DECK APPEARANCE MODAL */}
      <AppearanceModal
        isOpen={showAppearance}
        onClose={() => setShowAppearance(false)}
      />

      {/* RULES MODAL */}
      {showRules && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-[#0b130f] border border-casino-gold/50 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[88vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-white/10 pb-3 mb-4 sticky top-0 bg-[#0b130f] z-10">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-casino-gold" />
                <h3 className="font-display font-bold text-lg text-gold-gradient">
                  Official Bhabhi Thola Rules
                </h3>
              </div>
              <button
                onClick={() => setShowRules(false)}
                className="text-slate-400 hover:text-white text-sm px-2 py-1 rounded-md"
              >
                Close
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="bg-black/40 p-3 rounded-xl border border-white/10">
                <p className="font-bold text-casino-gold mb-1">1. Opening Move (Ace of Spades)</p>
                <p>The player holding the Ace of Spades (A♠) always leads Trick 1.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-blue-500/25">
                <p className="font-bold text-blue-300 mb-1">2. Trick 1 Safe Opening</p>
                <p>No Thola occurs in Trick 1. Players out of Spades discard safely, and the highest Spade leads Trick 2.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/10">
                <p className="font-bold text-casino-gold mb-1">3. Follow Suit</p>
                <p>From Trick 2 onward, players must follow the led suit if held. If all follow suit, cards clear and the highest card leads next.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-red-500/30">
                <p className="font-bold text-red-300 mb-1">4. Thola Penalty</p>
                <p>Throwing an off-suit card triggers a Thola: the trick stops and the highest card of the led suit picks up the pile.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-amber-500/25">
                <p className="font-bold text-amber-300 mb-1">5. Consecutive Thulla Relief & Power Card</p>
                <p>Taking two consecutive Tholas draws 1 relief card and passes lead. Winning on your final Power Card draws 1 card clockwise.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-emerald-500/25">
                <p className="font-bold text-emerald-300 mb-1">6. Safe & Bhabhi</p>
                <p>Clear all cards without winning on your final play to finish SAFE. The final remaining cardholder is BHABHI.</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2 mt-5">
              <button
                type="button"
                onClick={() => {
                  setShowRules(false);
                  setShowTutorial(true);
                }}
                className="flex-1 py-2.5 bg-emerald-700 hover:bg-emerald-600 text-white font-bold rounded-xl text-xs uppercase tracking-wider transition flex items-center justify-center gap-1.5"
              >
                <GraduationCap className="w-4 h-4" />
                <span>Play 30s Tutorial</span>
              </button>
              <button
                onClick={() => setShowRules(false)}
                className="flex-1 py-2.5 bg-casino-gold text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider hover:brightness-110 transition"
              >
                Return to Table
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Seat Badge without raw emojis or jarring pulse clutter
const PlayerSeatBadge: React.FC<{
  player: PlayerPublic;
  isTurn: boolean;
  isSelf?: boolean;
  isBhabhi?: boolean;
  isPrevBhabhi?: boolean;
  turnSeconds?: number;
  turnSecondsLimit?: number;
  gameStatus?: string;
}> = ({
  player,
  isTurn,
  isSelf = false,
  isBhabhi = false,
  isPrevBhabhi = false,
  turnSeconds = 15,
  turnSecondsLimit = 15,
  gameStatus,
}) => {
  const isSafe = Boolean(
    gameStatus &&
      gameStatus !== 'waiting' &&
      (player.isSafe || (gameStatus === 'in_progress' && (player.cardCount ?? 0) === 0))
  );
  const hasTimer = turnSecondsLimit > 0;
  const strokeDashoffset = hasTimer
    ? 175.93 * (1 - Math.max(0, turnSeconds) / turnSecondsLimit)
    : 0;
  const timerStrokeColor =
    turnSeconds <= 4 ? 'stroke-red-500' : turnSeconds <= 8 ? 'stroke-amber-400' : 'stroke-emerald-400';
  const timerTextColor =
    turnSeconds <= 4
      ? 'text-red-300 border-red-500/70'
      : turnSeconds <= 8
      ? 'text-amber-200 border-amber-400/70'
      : 'text-emerald-300 border-emerald-400/70';

  const miniCardBackCount = !isSelf && gameStatus === 'in_progress' && !isSafe ? Math.min(4, Math.max(0, player.cardCount || 0)) : 0;

  return (
    <div
      className={`flex flex-col items-center relative transition-all duration-300 ${
        isSafe ? 'opacity-40 grayscale contrast-75' : ''
      }`}
    >
      {isTurn && !isBhabhi && !isSafe && hasTimer && (
        <div
          className={`absolute -top-5 px-2 py-0.5 rounded-full bg-black/95 border text-[10px] font-mono font-bold flex items-center gap-1 shadow-xl z-30 tabular-nums ${timerTextColor}`}
        >
          <Clock className="w-2.5 h-2.5" />
          <span>{turnSeconds}s</span>
        </div>
      )}

      {!isTurn && isPrevBhabhi && !isSafe && (
        <div className="absolute -top-5 px-2 py-0.5 rounded-full bg-red-950/90 border border-red-500/60 text-red-200 text-[9px] font-bold uppercase tracking-wider flex items-center gap-1 shadow-lg z-30 whitespace-nowrap">
          <Flame className="w-2.5 h-2.5 text-red-400" />
          <span>Prev. Bhabhi</span>
        </div>
      )}

      <div className="relative flex items-center justify-center">
        {/* Mini Opponent Card-Back Fan */}
        {miniCardBackCount > 0 && (
          <div className="hidden sm:flex items-center -space-x-4 mr-1.5 pointer-events-none select-none">
            {Array.from({ length: miniCardBackCount }).map((_, idx) => (
              <div
                key={idx}
                style={{ transform: `rotate(${(idx - (miniCardBackCount - 1) / 2) * 8}deg)` }}
                className="opacity-95"
              >
                <CardView isFaceDown size="xs" className="w-4 h-6 rounded-[2px]" />
              </div>
            ))}
          </div>
        )}

        <div className="relative w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
          {isTurn && !isBhabhi && !isSafe && hasTimer && (
            <svg className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none z-10" viewBox="0 0 64 64">
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="2.5" />
              <circle
                cx="32"
                cy="32"
                r="28"
                fill="none"
                className={`transition-all duration-1000 ease-linear ${timerStrokeColor}`}
                strokeWidth="3.5"
                strokeDasharray={175.93}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
          )}

          <div
            className={`w-11 h-11 sm:w-12 sm:h-12 rounded-full p-0.5 shadow-xl transition-all ${
              isBhabhi
                ? 'bg-gradient-to-tr from-red-600 via-amber-500 to-red-600 ring-2 ring-red-500'
                : isPrevBhabhi
                ? 'bg-gradient-to-tr from-red-500/80 via-amber-400 to-red-500/80 ring-1 ring-red-400/70'
                : isSafe
                ? 'bg-slate-700 border border-slate-600'
                : 'bg-gradient-to-tr from-[#aa8620] via-[#f5d77f] to-[#aa8620]'
            }`}
          >
            <img src={player.avatarUrl} alt={player.name} className="w-full h-full rounded-full object-cover" />
          </div>

          {player.isHost && (
            <span className="absolute -top-0.5 -right-0.5 bg-casino-gold text-slate-950 rounded-full p-1 shadow z-20" title="Host">
              <Crown className="w-2.5 h-2.5" />
            </span>
          )}

          {isBhabhi && (
            <span className="absolute -bottom-1 -right-1 bg-red-600 text-white rounded-full p-1 shadow border border-amber-300 z-20">
              <Flame className="w-2.5 h-2.5" />
            </span>
          )}

          {isSafe && (
            <span className="absolute -bottom-1 -right-1 bg-emerald-600 text-white rounded-full p-1 shadow border border-emerald-300 z-20">
              <Shield className="w-2.5 h-2.5" />
            </span>
          )}
        </div>
      </div>

      <div
        className={`mt-0.5 backdrop-blur-md px-2.5 py-0.5 rounded-lg flex items-center gap-1.5 shadow-lg transition-colors z-20 ${
          isBhabhi
            ? 'bg-red-950/90 border border-red-500 text-red-200'
            : isSafe
            ? 'bg-slate-900/90 border border-slate-700 text-slate-400'
            : isTurn
            ? 'bg-amber-950/90 border border-amber-400/80 text-amber-100'
            : 'bg-black/85 border border-casino-gold/40 text-white'
        }`}
      >
        <span className="text-[10px] font-bold max-w-[64px] truncate">
          {player.name} {isSelf && '(You)'}
        </span>
        {isBhabhi ? (
          <span className="text-[9px] font-bold text-red-300 uppercase">BHABHI</span>
        ) : isSafe ? (
          <span className="text-[9px] font-bold text-emerald-400">SAFE</span>
        ) : gameStatus === 'waiting' ? (
          <span className="text-[9px] text-emerald-400 font-medium">Ready</span>
        ) : (
          <span className="text-[10px] text-amber-200 font-mono tabular-nums font-bold">
            {player.cardCount}
          </span>
        )}
        {!player.isConnected && (
          <span className="text-[8px] font-mono text-rose-400 uppercase">Off</span>
        )}
      </div>
    </div>
  );
};

const EmptySeatPlaceholder: React.FC<{ onAddBot: () => void }> = ({ onAddBot }) => (
  <button
    onClick={onAddBot}
    className="flex flex-col items-center group opacity-90 hover:opacity-100 transition cursor-pointer"
    title="Add Bot to Seat"
  >
    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 border-dashed border-amber-400/60 bg-black/65 flex items-center justify-center text-amber-300 group-hover:scale-105 transition shadow-lg">
      <Bot className="w-4 h-4 text-casino-gold" />
    </div>
    <div className="mt-0.5 bg-black/85 border border-amber-400/40 px-2 py-0.5 rounded-full text-[9px] text-amber-300 font-semibold shadow">
      + Add Bot
    </div>
  </button>
);

const EmptySeatWaiting: React.FC = () => (
  <div className="flex flex-col items-center opacity-55 pointer-events-none select-none">
    <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-full border border-dashed border-slate-700 bg-black/45 flex items-center justify-center text-slate-500">
      <span className="text-xs font-display">♠</span>
    </div>
    <div className="mt-0.5 bg-black/60 border border-slate-800 px-2 py-0.5 rounded-full text-[9px] text-slate-500 font-mono">
      Open
    </div>
  </div>
);
