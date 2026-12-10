'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import {
  Crown,
  Sparkles,
  Users,
  HelpCircle,
  ArrowRight,
  Spade,
  ShieldCheck,
  Sliders,
  LogOut,
  CheckCircle2,
  CircleDashed,
  Trophy,
  Gauge,
  Bot,
  Clock,
  GraduationCap,
} from 'lucide-react';
import { DeckType, BotSpeed, BotDifficulty } from '@/lib/types/game';
import { ProfileModal, UserProfile } from './ProfileModal';
import { AuthGate, TableCustomizer } from './StartFlow';
import { LeaderboardModal } from './LeaderboardModal';
import { TutorialModal } from './TutorialModal';
import { useTheme } from '@/lib/theme/theme-context';
import { getEventBannerTheme } from '@/lib/theme/types';
import { LANGUAGE_LABELS } from '@/lib/i18n';
import {
  signInWithGooglePopup,
  getAuthHeaders,
  setAuthSessionToken,
} from '@/lib/auth/google-client';

interface LobbyProps {
  playerId: string;
  initialRoomCode?: string;
  onJoinRoom: (roomId: string, playerName: string, roomCode: string, avatarUrl?: string) => void;
  onIdentityChange?: (playerId: string, playerName?: string, avatarUrl?: string) => void;
  onLogout?: () => Promise<void> | void;
}

interface RoomCodeDetectionResult {
  checked: boolean;
  exists: boolean;
  status?: string;
  playerCount?: number;
  maxPlayers?: number;
  roundNumber?: number;
}

export const Lobby: React.FC<LobbyProps> = ({
  playerId,
  initialRoomCode = '',
  onJoinRoom,
  onIdentityChange,
  onLogout,
}) => {
  const { theme, activeEvent, language, setLanguage, t } = useTheme();
  const [playerName, setPlayerName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('/avatars/male_m1.jpg');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [joinCode, setJoinCode] = useState(initialRoomCode);
  const [deckType, setDeckType] = useState<DeckType>('single');
  const [maxPlayers, setMaxPlayers] = useState<number>(4);
  const [botSpeed, setBotSpeed] = useState<BotSpeed>('normal');
  const [botDifficulty, setBotDifficulty] = useState<BotDifficulty>('pro');
  const [turnSecondsLimit, setTurnSecondsLimit] = useState<number>(15);
  const [showRules, setShowRules] = useState(false);
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [showTutorial, setShowTutorial] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [authProvider, setAuthProvider] = useState<'guest' | 'google' | 'facebook' | 'phone' | 'email'>('guest');
  const [guestGamesPlayed, setGuestGamesPlayed] = useState<number>(0);
  const [forceAuthModal, setForceAuthModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [isGuestLoading, setIsGuestLoading] = useState(false);
  const [error, setError] = useState('');

  const [detectionResult, setDetectionResult] = useState<RoomCodeDetectionResult | null>(null);
  const [isCheckingCode, setIsCheckingCode] = useState(false);
  const checkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (initialRoomCode && !joinCode) {
      setJoinCode(initialRoomCode);
    }
  }, [initialRoomCode, joinCode]);

  // Restore saved profile or gate entry cleanly
  useEffect(() => {
    const authChosen = localStorage.getItem('bhabhi_auth_chosen');
    const stored = localStorage.getItem('bhabhi_user_profile');
    if (!authChosen && !stored) {
      setShowAuthGate(true);
      return;
    }

    if (stored) {
      try {
        const parsed = JSON.parse(stored) as UserProfile;
        if (parsed.alias) setPlayerName(parsed.alias);
        if (parsed.avatarUrl) setAvatarUrl(parsed.avatarUrl);
        if (parsed.gender) setGender(parsed.gender);
        if (parsed.authProvider) setAuthProvider(parsed.authProvider);
        if (parsed.guestGamesPlayed !== undefined) setGuestGamesPlayed(parsed.guestGamesPlayed);
      } catch {}
    }

    fetch('/api/auth', { headers: getAuthHeaders(), credentials: 'include' })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.authenticated && d.user) {
          const u = d.user;
          setPlayerName(u.alias);
          setAvatarUrl(u.avatarUrl);
          setGender(u.gender || 'male');
          setAuthProvider(u.authProvider || 'guest');
          setGuestGamesPlayed(u.guestGamesPlayed || 0);
          onIdentityChange?.(u.id, u.alias, u.avatarUrl);
          setShowAuthGate(false);
        } else if (!stored) {
          setShowAuthGate(true);
        }
      })
      .catch(() => {});
  }, [onIdentityChange]);

  // Debounced Room Code Detection
  useEffect(() => {
    if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);

    const cleanCode = joinCode.trim().toUpperCase();
    if (cleanCode.length < 4) {
      setDetectionResult(null);
      setIsCheckingCode(false);
      return;
    }

    setIsCheckingCode(true);
    checkTimeoutRef.current = setTimeout(async () => {
      try {
        const res = await fetch(`/api/rooms?checkCode=${encodeURIComponent(cleanCode)}`);
        const data = await res.json();
        if (data.success && data.exists) {
          setDetectionResult({
            checked: true,
            exists: true,
            status: data.status,
            playerCount: data.playerCount,
            maxPlayers: data.maxPlayers,
            roundNumber: data.roundNumber,
          });
        } else {
          setDetectionResult({ checked: true, exists: false });
        }
      } catch {
        setDetectionResult(null);
      } finally {
        setIsCheckingCode(false);
      }
    }, 320);

    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, [joinCode]);

  const syncProfileState = (profile: UserProfile) => {
    setPlayerName(profile.alias);
    setAvatarUrl(profile.avatarUrl);
    setGender(profile.gender);
    setAuthProvider(profile.authProvider);
    setGuestGamesPlayed(profile.guestGamesPlayed || 0);
    if (profile.id) {
      onIdentityChange?.(profile.id, profile.alias, profile.avatarUrl);
    }
  };

  const handleGuestContinue = async () => {
    setError('');
    setIsGuestLoading(true);
    try {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const randGender = Math.random() > 0.5 ? 'male' : 'female';
      const randAvatar = `/avatars/${randGender}_${randGender === 'male' ? 'm' : 'f'}${Math.floor(Math.random() * 8) + 1}.jpg`;
      const guestAlias = `Guest-${randomNum}`;

      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          action: 'GUEST_LOGIN',
          alias: guestAlias,
          avatarUrl: randAvatar,
          gender: randGender,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success || !data.user) {
        setError(data.error || 'Could not start guest session.');
        return;
      }

      if (data.sessionToken) setAuthSessionToken(data.sessionToken);
      const u = data.user;
      const profile: UserProfile = {
        id: u.id,
        alias: u.alias,
        avatarUrl: u.avatarUrl,
        gender: u.gender || randGender,
        authProvider: 'guest',
        guestGamesPlayed: u.guestGamesPlayed || 0,
        gamesPlayed: u.gamesPlayed || 0,
        gamesWon: u.gamesWon || 0,
        bhabhiCount: u.bhabhiCount || 0,
      };
      localStorage.setItem('bhabhi_user_profile', JSON.stringify(profile));
      localStorage.setItem('bhabhi_auth_chosen', 'guest');
      syncProfileState(profile);
      setShowAuthGate(false);
    } catch {
      setError('Connection failed starting guest session.');
    } finally {
      setIsGuestLoading(false);
    }
  };

  const handleGoogleGateLogin = async () => {
    setError('');
    setIsGoogleLoading(true);
    try {
      const synced = await signInWithGooglePopup(gender, avatarUrl);
      const profile: UserProfile = {
        ...synced,
      };
      localStorage.setItem('bhabhi_user_profile', JSON.stringify(profile));
      localStorage.setItem('bhabhi_auth_chosen', 'google');
      syncProfileState(profile);
      setShowAuthGate(false);
    } catch (err: any) {
      setError(err?.message || 'Google Sign-In was cancelled or failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  const handleEmailGateSuccess = (profile: UserProfile) => {
    localStorage.setItem('bhabhi_user_profile', JSON.stringify(profile));
    localStorage.setItem('bhabhi_auth_chosen', profile.authProvider || 'email');
    syncProfileState(profile);
    setShowAuthGate(false);
  };

  const handleSignOutAction = async () => {
    await onLogout?.();
    setPlayerName('');
    setAuthProvider('guest');
    setGuestGamesPlayed(0);
    setShowAuthGate(true);
  };

  const resolveEffectivePlayerId = async (): Promise<string> => {
    if (playerId) return playerId;
    const stored = localStorage.getItem('bhabhi_user_profile');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.id) return parsed.id;
      } catch {}
    }
    const generated = 'guest_' + Math.random().toString(36).substring(2, 10);
    onIdentityChange?.(generated, playerName, avatarUrl);
    return generated;
  };

  const handleCreateRoom = async (overrideCode?: string) => {
    if (authProvider === 'guest' && guestGamesPlayed >= 2) {
      setError('Guest trial limit of 2 games reached. Please sign in to continue.');
      setForceAuthModal(true);
      setShowProfileModal(true);
      return;
    }
    if (!playerName.trim()) {
      setError('Please enter your player alias.');
      return;
    }
    setError('');
    setIsCreating(true);

    try {
      const activeId = await resolveEffectivePlayerId();
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          roomCode: overrideCode || undefined,
          playerId: activeId,
          playerName: playerName.trim(),
          avatarUrl,
          deckType,
          maxPlayers,
          botSpeed,
          botDifficulty,
          turnSecondsLimit,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onJoinRoom(data.roomId, playerName.trim(), data.roomCode, avatarUrl);
      } else {
        setError(data.error || 'Failed to create room.');
      }
    } catch (err: any) {
      setError('Connection failed: ' + err.message);
    } finally {
      setIsCreating(false);
    }
  };

  const handleJoinByCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (authProvider === 'guest' && guestGamesPlayed >= 2) {
      setError('Guest trial limit of 2 games reached. Please sign in to continue.');
      setForceAuthModal(true);
      setShowProfileModal(true);
      return;
    }
    if (!playerName.trim()) {
      setError('Please enter your player alias.');
      return;
    }
    if (!joinCode.trim()) {
      setError('Please enter a room code.');
      return;
    }
    setError('');
    const code = joinCode.trim().toUpperCase();
    setIsJoining(true);

    try {
      const checkRes = await fetch(`/api/rooms?checkCode=${encodeURIComponent(code)}`);
      const checkData = await checkRes.json();
      if (!checkData.success || !checkData.exists) {
        setError(`Table "${code}" was not found. Double-check the code or open a new table.`);
        return;
      }

      const activeId = await resolveEffectivePlayerId();
      const targetRoomId = checkData.roomId || 'room_' + code.toLowerCase();
      const joinRes = await fetch(
        `/api/rooms?roomId=${encodeURIComponent(targetRoomId)}&playerId=${encodeURIComponent(
          activeId
        )}&playerName=${encodeURIComponent(playerName.trim())}&avatarUrl=${encodeURIComponent(
          avatarUrl
        )}`,
        { credentials: 'include' }
      );
      const joinData = await joinRes.json();
      if (!joinRes.ok || joinData.error) {
        setError(joinData.error || 'Unable to join table.');
        return;
      }

      onJoinRoom(targetRoomId, playerName.trim(), code, avatarUrl);
    } catch (err: any) {
      setError('Connection failed: ' + err.message);
    } finally {
      setIsJoining(false);
    }
  };

  if (showAuthGate) {
    return (
      <AuthGate
        onGoogleLogin={handleGoogleGateLogin}
        onEmailAuthSuccess={handleEmailGateSuccess}
        onGuestContinue={handleGuestContinue}
        googleLoading={isGoogleLoading}
        guestLoading={isGuestLoading}
        authError={error || null}
      />
    );
  }

  return (
    <div
      className={`min-h-[100dvh] bg-gradient-to-b ${theme.bgGradient} text-slate-100 flex flex-col justify-between p-3 sm:p-5 md:p-8 transition-colors duration-500 overflow-x-hidden`}
    >
      {/* Live Event Announcement Broadcast Banner */}
      {activeEvent && activeEvent.isActive && (() => {
        const evtStyle = getEventBannerTheme(activeEvent.glowColor);
        return (
          <div className="max-w-5xl mx-auto w-full mb-3 animate-fadeIn">
            <div className={`${evtStyle.wrap} border rounded-xl px-3.5 py-2 flex items-center justify-between gap-3 backdrop-blur-md`}>
              <div className="flex items-center gap-2.5 overflow-hidden">
                <span className={`text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded font-mono shrink-0 ${evtStyle.badge}`}>
                  {activeEvent.tag || 'EVENT'}
                </span>
                <span className="text-xs font-semibold truncate">
                  {activeEvent.title}
                </span>
                <span className={`hidden md:inline text-xs truncate ${evtStyle.sub}`}>
                  — {activeEvent.description}
                </span>
              </div>
              {activeEvent.linkText && (
                <span className={`text-[10px] font-semibold tracking-wider uppercase shrink-0 ${evtStyle.accent}`}>
                  {activeEvent.linkText}
                </span>
              )}
            </div>
          </div>
        );
      })()}

      {/* Top Navigation Header */}
      <header className="flex flex-row justify-between items-center max-w-5xl mx-auto w-full border-b border-white/10 pb-3.5 gap-2">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-gradient-to-tr from-casino-goldDark to-casino-gold flex items-center justify-center shadow-gold shrink-0">
            <Spade className="w-5 h-5 text-slate-950 fill-slate-950" />
          </div>
          <div>
            <span className="font-display tracking-wider text-base sm:text-lg font-bold text-gold-gradient block leading-tight">
              BHABHI THOLA
            </span>
            <span className="hidden sm:inline-block text-[11px] text-slate-400">
              {theme.name}
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 flex-wrap justify-end">
          {/* Player Identity Pill */}
          <button
            onClick={() => {
              setForceAuthModal(false);
              setShowProfileModal(true);
            }}
            className={`min-h-[36px] flex items-center gap-1.5 px-2.5 py-1 rounded-full border bg-black/50 hover:bg-black/70 transition text-xs font-semibold ${
              authProvider === 'guest' ? 'border-amber-500/45' : 'border-casino-gold/55'
            }`}
            title="Open Player Profile"
          >
            <img
              src={avatarUrl}
              alt="Avatar"
              className="w-5 h-5 rounded-full object-cover ring-1 ring-casino-gold"
            />
            <span className="max-w-[78px] sm:max-w-[110px] truncate text-slate-100">
              {playerName || 'Guest'}
            </span>
            {authProvider === 'guest' ? (
              <span className="text-[10px] font-mono bg-amber-500/20 text-amber-300 px-1.5 py-0.5 rounded-full">
                {guestGamesPlayed}/2
              </span>
            ) : (
              <span className="text-[10px] bg-emerald-950 text-emerald-300 px-1.5 py-0.5 rounded-full border border-emerald-500/40 font-semibold">
                VIP
              </span>
            )}
          </button>

          {authProvider === 'guest' && (
            <button
              onClick={() => {
                setForceAuthModal(true);
                setShowProfileModal(true);
              }}
              className="min-h-[36px] flex items-center gap-1 px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 transition text-xs font-bold shadow-gold whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.signIn}</span>
            </button>
          )}

          <button
            onClick={() => setShowLeaderboard(true)}
            className="min-h-[36px] flex items-center justify-center px-2.5 py-1 rounded-full border border-white/15 bg-black/40 text-slate-200 hover:border-casino-gold/60 transition text-xs font-medium"
            title="Parlor Standings"
          >
            <Trophy className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden md:inline ml-1.5">Standings</span>
          </button>

          <button
            onClick={() => setShowTutorial(true)}
            className="min-h-[36px] flex items-center justify-center px-2.5 py-1 rounded-full border border-white/15 bg-black/40 text-slate-200 hover:border-casino-gold/60 transition text-xs font-medium"
            title="30s Interactive Tutorial"
          >
            <GraduationCap className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden md:inline ml-1.5">Tutorial</span>
          </button>

          <button
            onClick={() => setShowRules(true)}
            className="min-h-[36px] flex items-center justify-center px-2.5 py-1 rounded-full border border-white/15 bg-black/40 text-slate-200 hover:border-casino-gold/60 transition text-xs font-medium"
            title="Game Rules"
          >
            <HelpCircle className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden md:inline ml-1.5">{t.gameRules}</span>
          </button>

          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as any)}
            className="min-h-[36px] bg-black/50 border border-white/15 hover:border-casino-gold/60 text-slate-200 text-xs font-medium rounded-full px-2.5 py-1 cursor-pointer focus:outline-none"
            aria-label="Select Site Language"
          >
            {Object.entries(LANGUAGE_LABELS).map(([code, meta]) => (
              <option key={code} value={code} className="bg-slate-900 text-white">
                {meta.nativeName}
              </option>
            ))}
          </select>

          <Link
            href="/admin"
            className="min-h-[36px] flex items-center gap-1 px-2.5 py-1 rounded-full border border-white/15 hover:border-casino-gold/60 bg-black/40 text-slate-300 hover:text-casino-gold transition text-xs font-medium"
            title="Director Studio"
          >
            <Sliders className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden lg:inline">{t.adminPortal}</span>
          </Link>

          <button
            onClick={handleSignOutAction}
            className="min-h-[36px] flex items-center gap-1 px-2.5 py-1 rounded-full border border-red-500/35 bg-red-950/40 hover:bg-red-900/60 text-red-200 transition text-xs font-medium"
            title="Sign Out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden xl:inline">Sign Out</span>
          </button>
        </div>
      </header>

      {/* Main 2-Column Royal Lounge */}
      <main className="w-full max-w-5xl mx-auto my-auto py-5 sm:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Table Setup & Room Actions */}
          <section className="lg:col-span-6 bg-[#0b130f]/90 backdrop-blur-xl border border-casino-gold/35 rounded-2xl p-5 sm:p-7 shadow-[0_24px_60px_rgba(0,0,0,0.7)] space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl sm:text-3xl font-display font-bold text-gold-gradient tracking-wide">
                  Take Your Seat
                </h1>
                <p className="text-xs sm:text-sm text-slate-400 mt-1">
                  Open a private table with smart bots or invite friends with a 6-character code.
                </p>
              </div>
              <div className="p-2.5 rounded-xl bg-casino-gold/10 border border-casino-gold/30 shrink-0">
                <Crown className="w-5 h-5 text-casino-gold" />
              </div>
            </div>

            {error && (
              <div className="p-3 rounded-xl bg-red-950/80 border border-red-500/50 text-red-200 text-xs">
                {error}
              </div>
            )}

            {/* Player Alias & Avatar */}
            <div>
              <label className="block text-xs uppercase tracking-wider text-casino-gold font-semibold mb-1.5">
                Player Alias & Portrait
              </label>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={() => setShowProfileModal(true)}
                  className="relative group p-0.5 rounded-xl border border-casino-gold/60 bg-black/50 hover:scale-105 transition flex-shrink-0"
                  title="Edit Portrait"
                >
                  <img
                    src={avatarUrl}
                    alt={playerName}
                    className="w-11 h-11 rounded-lg object-cover"
                  />
                  <span className="absolute -bottom-1 -right-1 bg-casino-gold text-slate-950 text-[8px] font-bold rounded px-1">
                    EDIT
                  </span>
                </button>

                <input
                  type="text"
                  placeholder="Enter table alias"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  className="flex-1 bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl px-3.5 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none"
                />
              </div>
            </div>

            {/* Table Capacity (2 to 8 Players) */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs uppercase tracking-wider text-casino-gold font-semibold flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5" />
                  <span>Table Capacity</span>
                </label>
                <span className="text-xs text-emerald-400 font-mono">
                  {maxPlayers} Players
                </span>
              </div>
              <div className="grid grid-cols-7 gap-1 bg-black/50 p-1 rounded-xl border border-white/10">
                {[2, 3, 4, 5, 6, 7, 8].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setMaxPlayers(num)}
                    className={`min-h-[38px] rounded-lg text-xs font-bold transition flex items-center justify-center ${
                      maxPlayers === num
                        ? 'bg-casino-gold text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white hover:bg-white/5'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>
            </div>

            {/* Host Pacing & Bot AI Controls */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  <Bot className="w-3 h-3 text-casino-gold" />
                  <span>Bot AI</span>
                </label>
                <div className="grid grid-cols-3 gap-1 bg-black/50 p-1 rounded-xl border border-white/10">
                  {(['novice', 'pro', 'shark'] as BotDifficulty[]).map((diff) => (
                    <button
                      key={diff}
                      type="button"
                      onClick={() => setBotDifficulty(diff)}
                      className={`min-h-[32px] rounded-lg text-[11px] font-semibold capitalize transition ${
                        botDifficulty === diff
                          ? 'bg-casino-gold text-slate-950 shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {diff}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  <Gauge className="w-3 h-3 text-casino-gold" />
                  <span>Pace</span>
                </label>
                <div className="grid grid-cols-3 gap-1 bg-black/50 p-1 rounded-xl border border-white/10">
                  {(['fast', 'normal', 'relaxed'] as BotSpeed[]).map((spd) => (
                    <button
                      key={spd}
                      type="button"
                      onClick={() => setBotSpeed(spd)}
                      className={`min-h-[32px] rounded-lg text-[11px] font-semibold capitalize transition ${
                        botSpeed === spd
                          ? 'bg-emerald-500 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {spd}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold mb-1 flex items-center gap-1">
                  <Clock className="w-3 h-3 text-casino-gold" />
                  <span>Timer</span>
                </label>
                <div className="grid grid-cols-3 gap-1 bg-black/50 p-1 rounded-xl border border-white/10">
                  {[
                    { label: '15s', val: 15 },
                    { label: '30s', val: 30 },
                    { label: 'Off', val: 0 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setTurnSecondsLimit(opt.val)}
                      className={`min-h-[32px] rounded-lg text-[11px] font-semibold font-mono transition ${
                        turnSecondsLimit === opt.val
                          ? 'bg-amber-400 text-slate-950 shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Create Table CTA */}
            <button
              onClick={() => handleCreateRoom()}
              disabled={isCreating}
              className="w-full min-h-[48px] bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-bold py-3 px-4 rounded-xl shadow-gold hover:brightness-105 active:scale-[0.99] transition flex items-center justify-center gap-2 text-sm uppercase tracking-wider"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>{isCreating ? 'Opening Table...' : t.createRoom}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="relative flex py-1 items-center">
              <div className="flex-grow border-t border-white/10" />
              <span className="flex-shrink mx-3 text-slate-500 text-[11px] font-mono uppercase">
                or join by code
              </span>
              <div className="flex-grow border-t border-white/10" />
            </div>

            {/* Join Room Code Form */}
            <form onSubmit={handleJoinByCode} className="space-y-2.5">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="ROOM CODE"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="w-full min-h-[46px] bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl px-4 py-2.5 text-center tracking-[0.2em] font-mono text-casino-gold placeholder-slate-600 text-sm focus:outline-none uppercase"
                  />
                  {isCheckingCode && (
                    <span className="absolute right-3 top-3.5 text-[11px] font-mono text-slate-400">
                      ...
                    </span>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isJoining}
                  className="min-h-[46px] w-1/3 py-2.5 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-600 border border-emerald-500/60 text-white transition flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider font-bold"
                >
                  <Users className="w-4 h-4" />
                  <span>{isJoining ? 'Joining...' : 'Join'}</span>
                </button>
              </div>

              {detectionResult && (
                <div
                  className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between border ${
                    detectionResult.exists
                      ? 'bg-emerald-950/80 border-emerald-500/50 text-emerald-200'
                      : 'bg-black/60 border-amber-500/40 text-amber-200'
                  }`}
                >
                  {detectionResult.exists ? (
                    <>
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                        <span>
                          Table ready: {detectionResult.playerCount}/{detectionResult.maxPlayers} players
                        </span>
                      </span>
                      <span className="text-[10px] font-mono uppercase px-1.5 py-0.5 rounded bg-emerald-900/70">
                        {detectionResult.status === 'in_progress' ? 'Live' : 'Open'}
                      </span>
                    </>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <CircleDashed className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                      <span>No active table with this code yet.</span>
                    </span>
                  )}
                </div>
              )}
            </form>
          </section>

          {/* Right Column: Personal Felt, Deck & Format Customizer */}
          <section className="lg:col-span-6 space-y-4">
            <TableCustomizer deckType={deckType} onDeckTypeChange={setDeckType} />
          </section>
        </div>
      </main>

      {/* Profile Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setForceAuthModal(false);
        }}
        onProfileUpdated={syncProfileState}
        onLoggedOut={handleSignOutAction}
        forceAuthMode={forceAuthModal}
        currentProfile={{
          alias: playerName,
          avatarUrl,
          gender,
          authProvider,
          guestGamesPlayed,
        }}
      />

      {/* Rules Modal */}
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
                <p className="font-bold text-casino-gold mb-1">1. Opening Lead (Ace of Spades)</p>
                <p>The player dealt the Ace of Spades (A♠) always leads Trick 1 by playing it first.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-blue-500/25">
                <p className="font-bold text-blue-300 mb-1">2. Trick 1 Safe Opening</p>
                <p>No Thola penalty occurs in Trick 1. Missing Spades may discard any card safely, and the highest Spade leads Trick 2.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-white/10">
                <p className="font-bold text-casino-gold mb-1">3. Follow Suit & Clear</p>
                <p>Players must follow the led suit if held. If every active player follows suit, the trick is discarded and the highest card wins lead.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-red-500/30">
                <p className="font-bold text-red-300 mb-1">4. Thola Penalty</p>
                <p>If a player cannot follow suit from Trick 2 onward, throwing an off-suit card triggers a Thola: the highest card of the led suit picks up all cards in the trick.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-amber-500/25">
                <p className="font-bold text-amber-300 mb-1">5. Consecutive Thulla Relief & Power Card</p>
                <p>Taking two Tholas consecutively draws 1 relief card and rotates lead; winning a trick on your final Power Card draws 1 card from the next clockwise player.</p>
              </div>
              <div className="bg-black/40 p-3 rounded-xl border border-emerald-500/25">
                <p className="font-bold text-emerald-300 mb-1">6. Safe & Bhabhi</p>
                <p>Empty your hand cleanly to finish SAFE. The last player holding cards is declared BHABHI.</p>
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
                Back to Lounge
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Standings Leaderboard Modal */}
      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        currentPlayerId={playerId}
      />

      {/* 30s Interactive Tutorial Modal */}
      <TutorialModal
        isOpen={showTutorial}
        onClose={() => setShowTutorial(false)}
      />

      {/* Clean Footer */}
      <footer className="text-center text-xs text-slate-500 py-3 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between max-w-5xl mx-auto w-full gap-2">
        <span>Bhabhi Thola — Real-Time Card Table</span>
        <Link
          href="/admin"
          className="text-xs text-casino-gold/80 hover:text-casino-gold transition flex items-center gap-1.5 hover:underline"
        >
          <Sliders className="w-3.5 h-3.5" />
          <span>Director Studio</span>
        </Link>
      </footer>
    </div>
  );
};
