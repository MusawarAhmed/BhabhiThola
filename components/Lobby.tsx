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
  Layers,
  User,
  ShieldCheck,
  Search,
  Sliders,
} from 'lucide-react';
import { DeckType } from '@/lib/types/game';
import { ProfileModal, UserProfile } from './ProfileModal';
import { AuthGate, TableCustomizer } from './StartFlow';
import { useTheme } from '@/lib/theme/theme-context';
import { LANGUAGE_LABELS } from '@/lib/i18n';

interface LobbyProps {
  playerId: string;
  onJoinRoom: (roomId: string, playerName: string, roomCode: string, avatarUrl?: string) => void;
}

interface RoomCodeDetectionResult {
  checked: boolean;
  exists: boolean;
  status?: string;
  playerCount?: number;
  maxPlayers?: number;
  roundNumber?: number;
}

export const Lobby: React.FC<LobbyProps> = ({ playerId, onJoinRoom }) => {
  const { theme, activeEvent, language, setLanguage, t } = useTheme();
  const [playerName, setPlayerName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('/avatars/male_m1.jpg');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [joinCode, setJoinCode] = useState('');
  const [deckType, setDeckType] = useState<DeckType>('single');
  const [maxPlayers, setMaxPlayers] = useState<number>(4);
  const [showRules, setShowRules] = useState(false);
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [showAuthGate, setShowAuthGate] = useState(false);
  const [authProvider, setAuthProvider] = useState<'guest' | 'google' | 'facebook' | 'phone' | 'email'>('guest');
  const [guestGamesPlayed, setGuestGamesPlayed] = useState<number>(0);
  const [forceAuthModal, setForceAuthModal] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');

  // Live Room Code Detection State
  const [detectionResult, setDetectionResult] = useState<RoomCodeDetectionResult | null>(null);
  const [isCheckingCode, setIsCheckingCode] = useState(false);
  const checkTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Load saved profile on mount or show AuthGate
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

        if (parsed.id) {
          fetch(`/api/auth?userId=${encodeURIComponent(parsed.id)}`)
            .then((r) => r.json())
            .then((d) => {
              if (d.success && d.user) {
                setPlayerName(d.user.alias || parsed.alias);
                setAvatarUrl(d.user.avatarUrl || parsed.avatarUrl);
                setAuthProvider(d.user.authProvider || parsed.authProvider);
                setGuestGamesPlayed(d.user.guestGamesPlayed || 0);
              }
            })
            .catch(() => {});
        }
      } catch {}
    } else {
      const randomNum = Math.floor(100000 + Math.random() * 900000);
      const guestAlias = `Guest-${randomNum}`;
      const randGender = Math.random() > 0.5 ? 'male' : 'female';
      const randAvatar = `/avatars/${randGender}_${randGender === 'male' ? 'm' : 'f'}${Math.floor(Math.random() * 8) + 1}.jpg`;
      const initialProfile: UserProfile = {
        id: playerId || 'guest_' + Math.random().toString(36).substring(2, 9),
        alias: guestAlias,
        avatarUrl: randAvatar,
        gender: randGender,
        authProvider: 'guest',
        guestGamesPlayed: 0,
        gamesPlayed: 0,
        gamesWon: 0,
        bhabhiCount: 0,
      };
      localStorage.setItem('bhabhi_user_profile', JSON.stringify(initialProfile));
      setPlayerName(guestAlias);
      setAvatarUrl(randAvatar);
      setGender(randGender);
      setAuthProvider('guest');
      setGuestGamesPlayed(0);

      fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'GUEST_LOGIN',
          userId: initialProfile.id,
          alias: guestAlias,
          avatarUrl: randAvatar,
          gender: randGender,
        }),
      }).catch(() => {});
    }
  }, [playerId]);

  // Debounced Room Code Detection
  useEffect(() => {
    if (checkTimeoutRef.current) {
      clearTimeout(checkTimeoutRef.current);
    }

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
          setDetectionResult({
            checked: true,
            exists: false,
          });
        }
      } catch {
        setDetectionResult(null);
      } finally {
        setIsCheckingCode(false);
      }
    }, 350);

    return () => {
      if (checkTimeoutRef.current) clearTimeout(checkTimeoutRef.current);
    };
  }, [joinCode]);

  const handleProfileUpdated = (profile: UserProfile) => {
    setPlayerName(profile.alias);
    setAvatarUrl(profile.avatarUrl);
    setGender(profile.gender);
    setAuthProvider(profile.authProvider);
    if (profile.guestGamesPlayed !== undefined) {
      setGuestGamesPlayed(profile.guestGamesPlayed);
    }
  };

  const handleCreateRoom = async (overrideCode?: string) => {
    if (authProvider === 'guest' && guestGamesPlayed >= 2) {
      setError('Guest trial limit of 2 games reached! Please sign in with Google or Phone to continue.');
      setForceAuthModal(true);
      setShowProfileModal(true);
      return;
    }
    if (!playerName.trim()) {
      setError('Please enter your player alias');
      return;
    }
    setError('');
    setIsCreating(true);

    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomCode: overrideCode || undefined,
          playerId,
          playerName: playerName.trim(),
          avatarUrl,
          deckType,
          maxPlayers,
        }),
      });
      const data = await res.json();
      if (data.success) {
        onJoinRoom(data.roomId, playerName.trim(), data.roomCode, avatarUrl);
      } else {
        setError(data.error || 'Failed to create room');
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
      setError('Guest trial limit of 2 games reached! Please sign in with Google or Phone to continue.');
      setForceAuthModal(true);
      setShowProfileModal(true);
      return;
    }
    if (!playerName.trim()) {
      setError('Please enter your player alias');
      return;
    }
    if (!joinCode.trim()) {
      setError('Please enter a room code');
      return;
    }
    setError('');
    const code = joinCode.trim().toUpperCase();
    const roomId = 'room_' + code.toLowerCase();

    setIsJoining(true);
    try {
      // 1. Verify table actually exists before joining (never accidentally create a separate table!)
      const checkRes = await fetch(`/api/rooms?checkCode=${encodeURIComponent(code)}`);
      const checkData = await checkRes.json();

      if (!checkData.success || !checkData.exists) {
        setError(`Table with code "${code}" does not exist. Please verify the code or click "Create VIP Room".`);
        setIsJoining(false);
        return;
      }

      // 2. Pre-register player into existing shared table in DB
      const targetRoomId = checkData.roomId || roomId;
      await fetch(
        `/api/rooms?roomId=${encodeURIComponent(targetRoomId)}&playerId=${encodeURIComponent(
          playerId
        )}&playerName=${encodeURIComponent(playerName.trim())}&avatarUrl=${encodeURIComponent(
          avatarUrl
        )}`
      );
      onJoinRoom(targetRoomId, playerName.trim(), code, avatarUrl);
    } catch (err: any) {
      console.warn('Join error:', err);
      onJoinRoom(roomId, playerName.trim(), code, avatarUrl);
    } finally {
      setIsJoining(false);
    }
  };

  const handleGuestContinue = () => {
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    const guestAlias = `Guest-${randomNum}`;
    const randGender = Math.random() > 0.5 ? 'male' : 'female';
    const randAvatar = `/avatars/${randGender}_${randGender === 'male' ? 'm' : 'f'}${Math.floor(Math.random() * 8) + 1}.jpg`;
    const initialProfile: UserProfile = {
      id: playerId || 'guest_' + Math.random().toString(36).substring(2, 9),
      alias: guestAlias,
      avatarUrl: randAvatar,
      gender: randGender,
      authProvider: 'guest',
      guestGamesPlayed: 0,
      gamesPlayed: 0,
      gamesWon: 0,
      bhabhiCount: 0,
    };
    localStorage.setItem('bhabhi_user_profile', JSON.stringify(initialProfile));
    localStorage.setItem('bhabhi_auth_chosen', 'guest');
    setPlayerName(guestAlias);
    setAvatarUrl(randAvatar);
    setGender(randGender);
    setAuthProvider('guest');
    setGuestGamesPlayed(0);
    setShowAuthGate(false);

    fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'GUEST_LOGIN',
        userId: initialProfile.id,
        alias: guestAlias,
        avatarUrl: randAvatar,
        gender: randGender,
      }),
    }).catch(() => {});
  };

  const handleFacebookLogin = () => {
    const fbProfile: UserProfile = {
      id: 'fb_' + Math.random().toString(36).substring(2, 10),
      alias: 'Facebook Player',
      avatarUrl: '/avatars/male_m1.jpg',
      gender: 'male',
      authProvider: 'facebook',
      guestGamesPlayed: 0,
      gamesPlayed: 0,
      gamesWon: 0,
      bhabhiCount: 0,
      isVerified: true,
    };
    localStorage.setItem('bhabhi_user_profile', JSON.stringify(fbProfile));
    localStorage.setItem('bhabhi_auth_chosen', 'facebook');
    setPlayerName(fbProfile.alias);
    setAvatarUrl(fbProfile.avatarUrl);
    setAuthProvider('facebook');
    setShowAuthGate(false);
  };

  if (showAuthGate) {
    return (
      <AuthGate
        onGoogleLogin={() => {
          localStorage.setItem('bhabhi_auth_chosen', 'google');
          window.location.href = '/api/auth/google/login';
        }}
        onFacebookLogin={handleFacebookLogin}
        onGuestContinue={handleGuestContinue}
      />
    );
  }

  return (
    <div className={`min-h-[100dvh] bg-gradient-to-b ${theme.bgGradient} text-slate-100 flex flex-col justify-between p-2 sm:p-4 md:p-8 transition-colors duration-500 overflow-x-hidden`}>
      {/* Live Event Announcement Broadcast Banner */}
      {activeEvent && activeEvent.isActive && (
        <div className="max-w-5xl mx-auto w-full mb-3 -mt-1 animate-fadeIn">
          <div className="bg-gradient-to-r from-amber-500/20 via-yellow-500/30 to-amber-500/20 border border-amber-400/50 rounded-xl px-3 sm:px-4 py-2 flex items-center justify-between gap-3 shadow-[0_0_20px_rgba(251,191,36,0.25)] backdrop-blur-md">
            <div className="flex items-center gap-2 overflow-hidden">
              <span className="flex h-2 w-2 relative shrink-0">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
              </span>
              <span className="text-[10px] uppercase font-black tracking-widest px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-mono shrink-0">
                {activeEvent.tag || 'EVENT'}
              </span>
              <span className="text-xs font-bold text-amber-200 truncate">
                {activeEvent.title}
              </span>
              <span className="hidden md:inline text-xs text-amber-100/80 truncate">
                — {activeEvent.description}
              </span>
            </div>
            {activeEvent.linkText && (
              <span className="text-[10px] text-amber-300 font-semibold tracking-wider uppercase underline underline-offset-2 shrink-0">
                {activeEvent.linkText}
              </span>
            )}
          </div>
        </div>
      )}

      {/* Top Bar - Ultra-Responsive for 375px Mobile up to Desktop */}
      <header className="flex flex-row justify-between items-center max-w-5xl mx-auto w-full border-b border-casino-gold/20 pb-3 gap-2">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-full bg-gradient-to-tr from-casino-goldDark to-casino-gold flex items-center justify-center shadow-gold shrink-0">
            <Spade className="w-4 h-4 sm:w-6 sm:h-6 text-slate-950 fill-slate-950" />
          </div>
          <div>
            <span className="font-serif tracking-wider sm:tracking-widest text-sm sm:text-lg font-bold text-gold-gradient block leading-tight">
              BHABHI THOLA
            </span>
            <div className="flex items-center gap-1.5">
              <span className="hidden sm:block text-[10px] uppercase tracking-widest text-emerald-400 font-mono">
                Vercel Serverless • Neon Postgres
              </span>
              <span className="text-[9px] uppercase tracking-wider font-semibold px-1.5 py-0.2 rounded border border-casino-gold/40 bg-black/40 text-casino-gold hidden md:inline-block">
                {theme.name}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2.5">
          {/* Quick Profile Pill with Guest / VIP indicator */}
          <button
            onClick={() => {
              setForceAuthModal(false);
              setShowProfileModal(true);
            }}
            className={`flex items-center gap-1.5 px-2 sm:px-3 py-1 rounded-full border bg-slate-900/90 hover:bg-slate-800 transition text-[11px] sm:text-xs font-semibold shadow ${
              authProvider === 'guest' ? 'border-amber-500/50' : 'border-casino-gold/60'
            }`}
            title="Click to view VIP profile"
          >
            <img
              src={avatarUrl}
              alt="Avatar"
              className={`w-4 h-4 sm:w-5 sm:h-5 rounded-full object-cover ring-1 ${
                authProvider === 'guest' ? 'ring-amber-400' : 'ring-casino-gold'
              }`}
            />
            <span className={`max-w-[70px] sm:max-w-[95px] truncate ${
              authProvider === 'guest' ? 'text-amber-300' : 'text-casino-goldLight'
            }`}>
              {playerName || 'Guest'}
            </span>
            {authProvider === 'guest' ? (
              <span className="text-[9px] bg-amber-500/20 text-amber-300 px-1 py-0.2 rounded-full border border-amber-500/30">
                {guestGamesPlayed}/2
              </span>
            ) : (
              <span className="text-[8px] sm:text-[9px] bg-emerald-950 text-emerald-400 px-1 py-0.2 rounded-full border border-emerald-500/40 font-bold">
                VIP
              </span>
            )}
          </button>

          {/* Sign In or VIP Dashboard Action Pill */}
          {authProvider === 'guest' ? (
            <button
              onClick={() => {
                setForceAuthModal(true);
                setShowProfileModal(true);
              }}
              className="flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-gradient-to-r from-amber-400 to-amber-500 hover:brightness-110 text-slate-950 transition text-[11px] sm:text-xs font-bold shadow-gold whitespace-nowrap"
            >
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>{t.signIn}</span>
            </button>
          ) : (
            <button
              onClick={() => {
                setForceAuthModal(false);
                setShowProfileModal(true);
              }}
              className="flex items-center gap-1 px-2 sm:px-3 py-1 rounded-full border border-casino-gold/50 bg-slate-900/80 hover:bg-slate-800 text-casino-goldLight transition text-[11px] sm:text-xs font-semibold whitespace-nowrap"
            >
              <Crown className="w-3.5 h-3.5 text-casino-gold shrink-0" />
              <span className="hidden sm:inline">{t.dashboard}</span>
            </button>
          )}

          <button
            onClick={() => setShowRules(true)}
            className="flex items-center justify-center p-1.5 sm:px-2.5 sm:py-1 rounded-full border border-casino-gold/40 text-casino-goldLight hover:bg-casino-gold/10 transition text-xs font-medium"
            title="Game Rules"
          >
            <HelpCircle className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden md:inline ml-1">{t.gameRules}</span>
          </button>

          {/* Quick Language Selector Dropdown */}
          <div className="relative">
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as any)}
              className="appearance-none bg-slate-900/90 border border-slate-700 hover:border-casino-gold/60 text-slate-200 text-[11px] font-semibold rounded-full pl-2 sm:pl-2.5 pr-4 py-1 cursor-pointer focus:outline-none focus:ring-1 focus:ring-casino-gold transition shadow"
              title="Select Site Language"
            >
              {Object.entries(LANGUAGE_LABELS).map(([code, meta]) => (
                <option key={code} value={code} className="bg-slate-900 text-white">
                  {meta.flag} {meta.nativeName}
                </option>
              ))}
            </select>
          </div>

          {/* Admin Studio Quick Entry */}
          <Link
            href="/admin"
            className="flex items-center gap-1 px-2 sm:px-2.5 py-1 rounded-full border border-slate-700/80 hover:border-casino-gold/60 bg-slate-900/90 hover:bg-slate-800 text-slate-300 hover:text-casino-gold transition text-[11px] sm:text-xs font-medium shadow"
            title="Theme & Events Admin Studio (Passkey: admin777)"
          >
            <Sliders className="w-3.5 h-3.5 text-casino-gold" />
            <span className="hidden lg:inline">{t.adminPortal}</span>
          </Link>
        </div>
      </header>

      {/* Main Card */}
      <main className="w-full max-w-md mx-auto my-auto py-2 sm:py-6">
        <div className="bg-slate-900/85 backdrop-blur-md border-2 border-casino-gold/40 rounded-2xl p-3.5 sm:p-6 md:p-8 shadow-[0_15px_50px_rgba(0,0,0,0.85)] relative overflow-hidden">
          {/* Decorative Golden Corner Accents */}
          <div className="absolute top-0 left-0 w-6 h-6 sm:w-8 sm:h-8 border-t-2 border-l-2 border-casino-gold rounded-tl-xl pointer-events-none" />
          <div className="absolute top-0 right-0 w-6 h-6 sm:w-8 sm:h-8 border-t-2 border-r-2 border-casino-gold rounded-tr-xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-6 h-6 sm:w-8 sm:h-8 border-b-2 border-l-2 border-casino-gold rounded-bl-xl pointer-events-none" />
          <div className="absolute bottom-0 right-0 w-6 h-6 sm:w-8 sm:h-8 border-b-2 border-r-2 border-casino-gold rounded-br-xl pointer-events-none" />

          <div className="text-center mb-2.5 sm:mb-4">
            <div className="inline-flex items-center justify-center p-1 sm:p-2 rounded-full bg-casino-gold/10 border border-casino-gold/30 mb-1 sm:mb-2">
              <Crown className="w-4 h-4 sm:w-6 sm:h-6 text-casino-gold" />
            </div>
            <h1 className="text-xl sm:text-3xl font-serif font-bold text-gold-gradient tracking-wider">
              Royal Casino Table
            </h1>
            <p className="text-[10px] sm:text-xs text-slate-400 mt-0.5 sm:mt-1">
              Multiplayer trick-taking & penalty card showdown
            </p>
          </div>

          {error && (
            <div className="mb-3 p-2 rounded-lg bg-red-950/80 border border-red-500/50 text-red-200 text-xs text-center">
              {error}
            </div>
          )}

          {/* Player Alias & Clickable Avatar Selector */}
          <div className="mb-4 sm:mb-5">
            <label className="block text-[11px] sm:text-xs uppercase tracking-wider text-casino-gold font-semibold mb-1.5">
              Your Alias & Profile
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setShowProfileModal(true)}
                className="relative group p-0.5 rounded-xl border border-casino-gold/60 bg-black/50 hover:scale-105 transition flex-shrink-0"
                title="Click to change avatar & gender"
              >
                <img
                  src={avatarUrl}
                  alt={playerName}
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-lg object-cover"
                />
                <span className="absolute -bottom-1 -right-1 bg-casino-gold text-slate-950 text-[7px] font-black rounded px-1 shadow">
                  EDIT
                </span>
              </button>

              <div className="flex-1 relative">
                <input
                  type="text"
                  placeholder="e.g. CardShark, RoyalPlayer"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  maxLength={20}
                  className="w-full bg-slate-950/90 border border-slate-700 focus:border-casino-gold rounded-xl px-3 sm:px-4 py-2 sm:py-2.5 text-white placeholder-slate-500 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-casino-gold/40 transition"
                />
              </div>
            </div>
          </div>

          {/* Table Capacity (Person Limit: 2 to 8 Players) */}
          <div className="mb-4 sm:mb-5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-[11px] sm:text-xs uppercase tracking-wider text-casino-gold font-semibold flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-casino-gold" />
                <span>Table Capacity (Limit)</span>
              </label>
              <span className="text-[10px] text-emerald-400 font-mono">
                {maxPlayers} Max Players
              </span>
            </div>
            <div className="grid grid-cols-7 gap-1 bg-slate-950/90 p-1 rounded-xl border border-slate-700/80">
              {[2, 3, 4, 5, 6, 7, 8].map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => setMaxPlayers(num)}
                  className={`py-1 sm:py-1.5 rounded-lg text-xs font-bold transition flex flex-col items-center justify-center min-w-0 ${
                    maxPlayers === num
                      ? 'bg-gradient-to-r from-casino-goldDark to-casino-gold text-slate-950 shadow-gold'
                      : 'text-slate-400 hover:text-white hover:bg-slate-800'
                  }`}
                >
                  <span className="text-xs sm:text-sm">{num}</span>
                  {num === 4 && <span className="text-[6px] sm:text-[7px] font-normal leading-none -mt-0.5">VIP</span>}
                </button>
              ))}
            </div>
          </div>

          {/* Game Type, Table Style & Card Style Selector */}
          <div className="mb-5 sm:mb-6">
            <TableCustomizer deckType={deckType} onDeckTypeChange={setDeckType} />
          </div>

          {/* Action Tabs / Buttons */}
          <div className="space-y-4">
            <button
              onClick={() => handleCreateRoom()}
              disabled={isCreating}
              className="w-full bg-gradient-to-r from-casino-goldDark via-casino-gold to-casino-goldDark text-slate-950 font-bold py-3.5 px-4 rounded-xl shadow-gold hover:opacity-95 active:scale-[0.99] transition flex items-center justify-center gap-2 group text-sm uppercase tracking-wider"
            >
              <Sparkles className="w-4 h-4 text-slate-950" />
              <span>{isCreating ? 'Opening Table...' : t.createRoom}</span>
              <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition" />
            </button>

            <div className="relative flex py-2 items-center">
              <div className="flex-grow border-t border-slate-800"></div>
              <span className="flex-shrink mx-3 text-slate-500 text-xs font-mono uppercase">
                or join existing
              </span>
              <div className="flex-grow border-t border-slate-800"></div>
            </div>

            {/* Room Code with Live Auto-Detection */}
            <form onSubmit={handleJoinByCode} className="space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type="text"
                    placeholder="ROOM CODE"
                    value={joinCode}
                    onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                    maxLength={6}
                    className="w-full bg-slate-950/90 border border-slate-700 focus:border-casino-gold rounded-xl px-4 py-3 text-center tracking-widest font-mono text-casino-gold placeholder-slate-600 text-sm focus:outline-none focus:ring-2 focus:ring-casino-gold/40 uppercase"
                  />
                  {isCheckingCode && (
                    <div className="absolute right-3 top-3.5">
                      <span className="animate-spin text-xs">⏳</span>
                    </div>
                  )}
                </div>

                <button
                  type="submit"
                  disabled={isJoining}
                  className={`w-1/3 py-3 px-3 rounded-xl transition flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider font-semibold shadow ${
                    detectionResult?.exists
                      ? 'bg-emerald-600 hover:bg-emerald-500 text-white border border-emerald-400'
                      : 'bg-emerald-700 hover:bg-emerald-600 border border-emerald-500 text-white'
                  }`}
                >
                  <Users className="w-4 h-4" />
                  <span>{isJoining ? 'Joining...' : 'Join'}</span>
                </button>
              </div>

              {/* Live Room Code Detection Feedback Banner */}
              {detectionResult && (
                <div
                  className={`px-3 py-2 rounded-xl text-xs flex items-center justify-between border transition animate-fadeIn ${
                    detectionResult.exists
                      ? 'bg-emerald-950/90 border-emerald-500/70 text-emerald-300'
                      : 'bg-slate-950/90 border-amber-500/50 text-amber-300'
                  }`}
                >
                  {detectionResult.exists ? (
                    <>
                      <span>
                        🟢 <strong>Table Found:</strong> {detectionResult.playerCount}/
                        {detectionResult.maxPlayers} Players
                        {detectionResult.status === 'in_progress' ? ' • Match In Progress' : ' • Waiting'}
                      </span>
                      <span className="text-[10px] font-mono uppercase bg-emerald-900/60 px-1.5 py-0.5 rounded">
                        Ready
                      </span>
                    </>
                  ) : (
                    <>
                      <span>
                        ✨ <strong>New Code:</strong> Table doesn&apos;t exist yet.
                      </span>
                      <span className="text-[10px] font-mono text-amber-400">
                        Click Create to host!
                      </span>
                    </>
                  )}
                </div>
              )}
            </form>
          </div>
        </div>
      </main>

      {/* Profile & Avatar Selector Modal */}
      <ProfileModal
        isOpen={showProfileModal}
        onClose={() => {
          setShowProfileModal(false);
          setForceAuthModal(false);
        }}
        onProfileUpdated={handleProfileUpdated}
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
          <div className="bg-slate-900 border-2 border-casino-gold/60 rounded-2xl max-w-xl w-full p-6 shadow-2xl relative max-h-[88vh] overflow-y-auto">
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 mb-4 sticky top-0 bg-slate-900 z-10">
              <div className="flex items-center gap-2">
                <Crown className="w-5 h-5 text-casino-gold" />
                <h3 className="font-serif font-bold text-lg text-gold-gradient">
                  Official Bhabhi Thola Rules
                </h3>
              </div>
              <button
                onClick={() => setShowRules(false)}
                className="text-slate-400 hover:text-white text-sm px-2 py-1 rounded-md"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-300 leading-relaxed">
              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <p className="font-bold text-casino-gold mb-1">1. The Opening Move (Ace of Spades A♠)</p>
                <p>
                  The player holding the <strong>Ace of Spades (A♠)</strong> MUST start the game by playing it.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-blue-900/40">
                <p className="font-bold text-blue-400 mb-1">2. First Round Safety (Safe Opening)</p>
                <p>
                  In the very first trick (A♠ lead), if any player doesn&apos;t have a Spade, they can play any off-suit card safely. <strong>No Thola can happen in Trick 1!</strong> All played cards are sent to the discard pile, and the highest spade player leads Trick 2.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-slate-800">
                <p className="font-bold text-casino-gold mb-1">3. Must Follow Suit</p>
                <p>
                  In subsequent tricks, players MUST follow the suit led if they have a card of that suit. If all players follow suit, the highest card of the suit led wins, cards are cleared, and the winner leads the next trick.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-red-900/40">
                <p className="font-bold text-red-400 mb-1">4. The &quot;Thola&quot; (Penalty Hit!)</p>
                <p>
                  When a player has <strong>NO cards of the suit led</strong>, they can throw <strong>ANY</strong> card from their hand. This is a <strong>THOLA</strong>. The trick ends immediately, and the player who played the <strong>highest card of the led suit</strong> must pick up the entire trick into their hand!
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-amber-900/40">
                <p className="font-bold text-amber-400 mb-1">5. Consecutive Thulla Relief (Taking Thullas Repeatedly)</p>
                <p>
                  To prevent an unfair endless loop when a player is repeatedly targeted with <strong>consecutive Tholas (2 in a row)</strong>:
                  <br />• <strong>Card Relief:</strong> The victim draws 1 card from the next active player to diversify their suits.
                  <br />• <strong>Lead Rotation:</strong> The lead passes to the player who gave the Thola (or next clockwise player) so the victim is not trapped leading again!
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-purple-900/40">
                <p className="font-bold text-purple-400 mb-1">6. The &quot;Power Card&quot; Rule (Winning on Last Card)</p>
                <p>
                  If you play your final card and that card happens to <strong>WIN the trick</strong> (highest card of suit led), you cannot escape yet! Because the winner holds the power and must lead the next trick, you must <strong>take 1 card from the next active player</strong> to your left (clockwise) and continue playing.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-emerald-900/40">
                <p className="font-bold text-emerald-400 mb-1">7. Clearing Hand & Becoming SAFE</p>
                <p>
                  A player becomes <strong>SAFE</strong> (winner) when they run out of cards cleanly without winning the trick on their final card or taking a Thola.
                </p>
              </div>

              <div className="bg-slate-950 p-3 rounded-xl border border-rose-900/40">
                <p className="font-bold text-rose-400 mb-1">8. The &quot;Bhabhi&quot; (Loser)</p>
                <p>
                  Play continues until only <strong>ONE player</strong> remains holding cards. That last remaining player is the <strong>BHABHI</strong>!
                </p>
              </div>
            </div>

            <button
              onClick={() => setShowRules(false)}
              className="mt-6 w-full py-2.5 bg-casino-gold text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider hover:opacity-90 transition shadow-gold"
            >
              Understood, Let&apos;s Play
            </button>
          </div>
        </div>
      )}

      {/* Footer */}
      <footer className="text-center text-[11px] text-slate-500 py-3 border-t border-slate-900/80 flex flex-col sm:flex-row items-center justify-between max-w-5xl mx-auto w-full gap-2">
        <span>Engineered with Next.js App Router • Vercel Serverless WebSockets • Neon Serverless PostgreSQL</span>
        <Link
          href="/admin"
          className="text-xs text-casino-gold/80 hover:text-casino-gold transition flex items-center gap-1 hover:underline"
          title="Open Master Admin Studio (Theme, Physics & Events)"
        >
          <Sliders className="w-3 h-3 text-casino-gold" />
          <span>Admin Theme Studio ({theme.name})</span>
        </Link>
      </footer>
    </div>
  );
};
