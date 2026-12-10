'use client';

import React, { useState, useEffect } from 'react';
import {
  Crown,
  Sparkles,
  Check,
  X,
  Phone,
  User,
  ShieldCheck,
  KeyRound,
  Trophy,
  AlertTriangle,
  LogOut,
  Mail,
  Lock,
  BarChart3,
  Dice5,
} from 'lucide-react';
import {
  signInWithGooglePopup,
  signOutGoogle,
  getAuthHeaders,
  setAuthSessionToken,
} from '@/lib/auth/google-client';

export interface UserProfile {
  id?: string;
  alias: string;
  avatarUrl: string;
  gender: 'male' | 'female';
  authProvider: 'guest' | 'google' | 'facebook' | 'phone' | 'email';
  identifier?: string;
  email?: string;
  phone?: string;
  gamesPlayed?: number;
  gamesWon?: number;
  bhabhiCount?: number;
  guestGamesPlayed?: number;
  hasPassword?: boolean;
  isVerified?: boolean;
}

const MALE_AVATARS = [
  '/avatars/male_m1.jpg',
  '/avatars/male_m2.jpg',
  '/avatars/male_m3.jpg',
  '/avatars/male_m4.jpg',
  '/avatars/male_m5.jpg',
  '/avatars/male_m6.jpg',
  '/avatars/male_m7.jpg',
  '/avatars/male_m8.jpg',
];

const FEMALE_AVATARS = [
  '/avatars/female_f1.jpg',
  '/avatars/female_f2.jpg',
  '/avatars/female_f3.jpg',
  '/avatars/female_f4.jpg',
  '/avatars/female_f5.jpg',
  '/avatars/female_f6.jpg',
  '/avatars/female_f7.jpg',
  '/avatars/female_f8.jpg',
];

interface ProfileModalProps {
  isOpen: boolean;
  onClose: () => void;
  onProfileUpdated: (profile: UserProfile) => void;
  onLoggedOut?: () => void;
  currentProfile?: Partial<UserProfile>;
  forceAuthMode?: boolean;
}

export const ProfileModal: React.FC<ProfileModalProps> = ({
  isOpen,
  onClose,
  onProfileUpdated,
  onLoggedOut,
  forceAuthMode = false,
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'auth' | 'stats'>('profile');
  const [alias, setAlias] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [selectedAvatar, setSelectedAvatar] = useState('/avatars/male_m1.jpg');
  const [authMethod, setAuthMethod] = useState<'guest' | 'google' | 'facebook' | 'phone' | 'email'>('guest');
  const [userId, setUserId] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [gamesPlayed, setGamesPlayed] = useState(0);
  const [gamesWon, setGamesWon] = useState(0);
  const [bhabhiCount, setBhabhiCount] = useState(0);
  const [guestGamesPlayed, setGuestGamesPlayed] = useState(0);
  const [hasPassword, setHasPassword] = useState(false);

  // Authentication form states
  const [emailMode, setEmailMode] = useState<'signin' | 'signup'>('signin');
  const [emailInput, setEmailInput] = useState('');
  const [emailAliasInput, setEmailAliasInput] = useState('');
  const [emailPasswordInput, setEmailPasswordInput] = useState('');
  const [phoneInput, setPhoneInput] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [showPhoneOtp, setShowPhoneOtp] = useState(false);
  const [previewOtpCode, setPreviewOtpCode] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [statusMessage, setStatusMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const generateRandomGuest = () => {
    const randomNum = Math.floor(100000 + Math.random() * 900000);
    setAlias(`Guest-${randomNum}`);
    const randGender = Math.random() > 0.5 ? 'male' : 'female';
    setGender(randGender);
    const avatars = randGender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
    setSelectedAvatar(avatars[Math.floor(Math.random() * avatars.length)]);
  };

  useEffect(() => {
    if (!isOpen) return;
    setStatusMessage(null);
    if (forceAuthMode) {
      setActiveTab('auth');
    }

    const stored = localStorage.getItem('bhabhi_user_profile');
    if (stored) {
      try {
        const parsed = JSON.parse(stored) as UserProfile;
        setUserId(parsed.id || '');
        setAlias(parsed.alias || '');
        setGender(parsed.gender || 'male');
        setSelectedAvatar(parsed.avatarUrl || MALE_AVATARS[0]);
        setAuthMethod(parsed.authProvider || 'guest');
        setEmail(parsed.email || (parsed.authProvider === 'google' || parsed.authProvider === 'email' ? parsed.identifier || '' : ''));
        setPhone(parsed.phone || (parsed.authProvider === 'phone' ? parsed.identifier || '' : ''));
        setGamesPlayed(parsed.gamesPlayed || 0);
        setGamesWon(parsed.gamesWon || 0);
        setBhabhiCount(parsed.bhabhiCount || 0);
        setGuestGamesPlayed(parsed.guestGamesPlayed || 0);
        setHasPassword(Boolean(parsed.hasPassword));
      } catch {}
    }

    fetch('/api/auth', { headers: getAuthHeaders(), credentials: 'include' })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.authenticated && data.user) {
          const u = data.user;
          setUserId(u.id);
          setAlias(u.alias);
          setGender(u.gender || 'male');
          setSelectedAvatar(u.avatarUrl || MALE_AVATARS[0]);
          setAuthMethod(u.authProvider || 'guest');
          setEmail(u.email || '');
          setPhone(u.phone || '');
          setGamesPlayed(u.gamesPlayed || 0);
          setGamesWon(u.gamesWon || 0);
          setBhabhiCount(u.bhabhiCount || 0);
          setGuestGamesPlayed(u.guestGamesPlayed || 0);
          setHasPassword(Boolean(u.hasPassword));
        }
      })
      .catch(() => {});
  }, [isOpen, forceAuthMode]);

  if (!isOpen) return null;

  const currentAvatars = gender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;

  const handleGenderSwitch = (newGender: 'male' | 'female') => {
    setGender(newGender);
    const newSet = newGender === 'male' ? MALE_AVATARS : FEMALE_AVATARS;
    if (!newSet.includes(selectedAvatar)) {
      setSelectedAvatar(newSet[0]);
    }
  };

  const applyAuthenticatedUser = (u: any, fallbackProvider?: UserProfile['authProvider']) => {
    const provider = (u.authProvider || fallbackProvider || 'email') as UserProfile['authProvider'];
    const updated: UserProfile = {
      id: u.id,
      alias: u.alias,
      avatarUrl: u.avatarUrl || selectedAvatar,
      gender: (u.gender as 'male' | 'female') || gender,
      authProvider: provider,
      email: u.email || undefined,
      phone: u.phone || undefined,
      identifier: u.email || u.phone || u.alias,
      gamesPlayed: u.gamesPlayed || 0,
      gamesWon: u.gamesWon || 0,
      bhabhiCount: u.bhabhiCount || 0,
      guestGamesPlayed: u.guestGamesPlayed || 0,
      hasPassword: Boolean(u.hasPassword),
      isVerified: Boolean(u.isVerified),
    };

    localStorage.setItem('bhabhi_user_profile', JSON.stringify(updated));
    localStorage.setItem('bhabhi_auth_chosen', provider);
    if (u.id) sessionStorage.setItem('bhabhi_player_id', u.id);

    setUserId(u.id);
    setAlias(u.alias);
    setGender(updated.gender);
    setSelectedAvatar(updated.avatarUrl);
    setAuthMethod(provider);
    setEmail(u.email || '');
    setPhone(u.phone || '');
    setGamesPlayed(updated.gamesPlayed || 0);
    setGamesWon(updated.gamesWon || 0);
    setBhabhiCount(updated.bhabhiCount || 0);
    setGuestGamesPlayed(updated.guestGamesPlayed || 0);
    setHasPassword(Boolean(u.hasPassword));
    onProfileUpdated(updated);
  };

  // 1. Official Google Popup Sign-In
  const handleOfficialGoogleSignIn = async () => {
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const synced = await signInWithGooglePopup(gender, selectedAvatar);
      applyAuthenticatedUser(synced, 'google');
      setStatusMessage({ text: `Signed in with Google (${synced.email}).`, type: 'success' });
    } catch (err: any) {
      setStatusMessage({
        text: err?.message || 'Google Sign-In was cancelled or failed. Please try again.',
        type: 'error',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // 2. Email & Password Login / Signup
  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(
          emailMode === 'signup'
            ? {
                action: 'EMAIL_SIGNUP',
                email: emailInput.trim(),
                alias: emailAliasInput.trim() || alias,
                password: emailPasswordInput,
                avatarUrl: selectedAvatar,
                gender,
              }
            : {
                action: 'PASSWORD_LOGIN',
                identifier: emailInput.trim(),
                password: emailPasswordInput,
              }
        ),
      });

      const data = await res.json();
      if (data.success && data.user) {
        if (data.sessionToken) setAuthSessionToken(data.sessionToken);
        applyAuthenticatedUser(data.user, data.user.authProvider || 'email');
        setEmailPasswordInput('');
        setStatusMessage({
          text: emailMode === 'signup' ? 'Account created and signed in.' : `Signed in as ${data.user.alias}.`,
          type: 'success',
        });
      } else {
        setStatusMessage({ text: data.error || 'Authentication failed.', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'Network error during authentication.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  // 3. Phone OTP Request
  const handleSendPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phoneInput.trim()) {
      setStatusMessage({ text: 'Please enter a phone number (8–15 digits).', type: 'error' });
      return;
    }
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'PHONE_SEND_OTP',
          phone: phoneInput.trim(),
        }),
      });
      const data = await res.json();
      if (data.success) {
        setShowPhoneOtp(true);
        setPreviewOtpCode(data.previewMode && data.previewCode ? String(data.previewCode) : null);
        setStatusMessage({
          text: data.previewMode && data.previewCode
            ? `Verification code ready (Preview Mode): ${data.previewCode}`
            : `Verification code sent to ${phoneInput}.`,
          type: 'success',
        });
      } else {
        setStatusMessage({ text: data.error || 'Failed to generate verification code.', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'Network error requesting verification code.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  // 4. Phone OTP Verification
  const handleVerifyPhoneOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          action: 'PHONE_VERIFY_OTP',
          phone: phoneInput.trim(),
          code: verificationCode.trim(),
          alias: alias.startsWith('Guest-') ? `VIP_${phoneInput.replace(/\D/g, '').slice(-4)}` : alias,
          avatarUrl: selectedAvatar,
          gender,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        if (data.sessionToken) setAuthSessionToken(data.sessionToken);
        applyAuthenticatedUser(data.user, 'phone');
        setShowPhoneOtp(false);
        setPreviewOtpCode(null);
        setVerificationCode('');
        setStatusMessage({ text: `Phone verified (${data.user.phone}).`, type: 'success' });
      } else {
        setStatusMessage({ text: data.error || 'Invalid verification code.', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'Network error verifying code.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  // 5. Save Password (8+ chars, authenticated)
  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPassword || newPassword.length < 8) {
      setStatusMessage({ text: 'Password must be at least 8 characters long.', type: 'error' });
      return;
    }
    if (newPassword !== confirmPassword) {
      setStatusMessage({ text: 'Passwords do not match.', type: 'error' });
      return;
    }

    setIsLoading(true);
    setStatusMessage(null);

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          action: 'SET_PASSWORD',
          password: newPassword,
        }),
      });
      const data = await res.json();
      if (data.success) {
        setHasPassword(true);
        setNewPassword('');
        setConfirmPassword('');
        setStatusMessage({ text: 'Password saved. You can now sign in from any device.', type: 'success' });

        const stored = localStorage.getItem('bhabhi_user_profile');
        if (stored) {
          const parsed = JSON.parse(stored);
          parsed.hasPassword = true;
          localStorage.setItem('bhabhi_user_profile', JSON.stringify(parsed));
        }
      } else {
        setStatusMessage({ text: data.error || 'Could not save password.', type: 'error' });
      }
    } catch {
      setStatusMessage({ text: 'Network error saving password.', type: 'error' });
    } finally {
      setIsLoading(false);
    }
  };

  // 6. Save Profile
  const handleSave = async () => {
    const finalAlias = alias.trim() || `Guest-${Math.floor(100000 + Math.random() * 900000)}`;
    const finalProfile: UserProfile = {
      id: userId,
      alias: finalAlias,
      avatarUrl: selectedAvatar,
      gender,
      authProvider: authMethod,
      identifier: authMethod === 'google' || authMethod === 'email' ? email : authMethod === 'phone' ? phone : undefined,
      email: email || undefined,
      phone: phone || undefined,
      gamesPlayed,
      gamesWon,
      bhabhiCount,
      guestGamesPlayed,
      hasPassword,
    };

    try {
      const res = await fetch('/api/auth', {
        method: 'POST',
        headers: getAuthHeaders(),
        credentials: 'include',
        body: JSON.stringify({
          action: 'UPDATE_PROFILE',
          alias: finalAlias,
          avatarUrl: selectedAvatar,
          gender,
        }),
      });
      const data = await res.json();
      if (data.success && data.user) {
        finalProfile.id = data.user.id;
        finalProfile.alias = data.user.alias;
        finalProfile.avatarUrl = data.user.avatarUrl;
      }
    } catch {}

    localStorage.setItem('bhabhi_user_profile', JSON.stringify(finalProfile));
    onProfileUpdated(finalProfile);
    onClose();
  };

  // 7. Complete Sign Out
  const handleLogout = async () => {
    setIsLoading(true);
    try {
      await signOutGoogle();
      localStorage.removeItem('bhabhi_user_profile');
      localStorage.removeItem('bhabhi_auth_chosen');
      sessionStorage.removeItem('bhabhi_player_id');
    } finally {
      setIsLoading(false);
      onClose();
      onLoggedOut?.();
    }
  };

  const isGuestOverLimit = authMethod === 'guest' && guestGamesPlayed >= 2;

  return (
    <div className="fixed inset-0 z-50 bg-black/85 backdrop-blur-md flex items-center justify-center p-2 sm:p-5 overflow-y-auto">
      <div className="bg-[#0b120e] border border-casino-gold/45 rounded-2xl w-full max-w-[96vw] sm:max-w-2xl md:max-w-3xl lg:max-w-4xl shadow-[0_24px_64px_rgba(0,0,0,0.9)] relative text-slate-100 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="flex justify-between items-center px-4 sm:px-6 py-3.5 border-b border-white/10 bg-black/40">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-2 rounded-xl bg-casino-gold/15 border border-casino-gold/40 shrink-0">
              <Crown className="w-5 h-5 text-casino-gold" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="font-display font-bold text-base sm:text-xl text-gold-gradient tracking-wide truncate">
                  Player Profile & Security
                </h3>
                {authMethod !== 'guest' ? (
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-950 border border-emerald-500/50 text-emerald-300 font-semibold flex items-center gap-1 shrink-0">
                    <ShieldCheck className="w-3 h-3" /> Verified Member
                  </span>
                ) : (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-semibold flex items-center gap-1 shrink-0 ${
                      isGuestOverLimit
                        ? 'bg-red-950 border border-red-500/60 text-red-300'
                        : 'bg-amber-950/60 border border-amber-500/40 text-amber-300'
                    }`}
                  >
                    <User className="w-3 h-3" /> Guest ({guestGamesPlayed}/2)
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400 truncate">
                Manage your table avatar, cross-device sign-in, and match record
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition shrink-0 ml-2"
            aria-label="Close profile dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-white/10 bg-black/25 px-3 sm:px-6 gap-1 sm:gap-2 pt-2 overflow-x-auto">
          <button
            onClick={() => setActiveTab('profile')}
            className={`py-2.5 px-3 sm:px-4 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'profile'
                ? 'border-casino-gold text-casino-gold bg-[#0b120e]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            <span>Profile & Avatars</span>
          </button>
          <button
            onClick={() => setActiveTab('auth')}
            className={`py-2.5 px-3 sm:px-4 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'auth'
                ? 'border-casino-gold text-casino-gold bg-[#0b120e]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Sign-In & Security</span>
          </button>
          <button
            onClick={() => setActiveTab('stats')}
            className={`py-2.5 px-3 sm:px-4 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-1.5 whitespace-nowrap ${
              activeTab === 'stats'
                ? 'border-casino-gold text-casino-gold bg-[#0b120e]'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Match Stats</span>
          </button>
        </div>

        {isGuestOverLimit && (
          <div className="mx-4 sm:mx-6 mt-4 p-3 bg-red-950/80 border border-red-500/60 rounded-xl flex items-center gap-3 text-red-200 text-xs">
            <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
            <div className="flex-1">
              <strong>Guest Trial Completed (2/2):</strong> Sign in with Google, Email, or Phone to keep playing unlimited rounds.
            </div>
            <button
              onClick={() => setActiveTab('auth')}
              className="px-3 py-1.5 bg-red-600 hover:bg-red-500 text-white font-semibold rounded-lg text-xs transition shrink-0"
            >
              Sign In
            </button>
          </div>
        )}

        {statusMessage && (
          <div
            className={`mx-4 sm:mx-6 mt-3 p-2.5 rounded-xl border text-xs text-center font-medium ${
              statusMessage.type === 'success'
                ? 'bg-emerald-950/80 border-emerald-500/60 text-emerald-200'
                : 'bg-red-950/80 border-red-500/60 text-red-200'
            }`}
          >
            {statusMessage.text}
          </div>
        )}

        <div className="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5">
          {/* TAB 1: PROFILE & AVATARS */}
          {activeTab === 'profile' && (
            <div className="space-y-5">
              <div className="bg-black/40 p-4 rounded-2xl border border-casino-gold/25 flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="flex flex-col sm:flex-row items-center gap-3.5 text-center sm:text-left">
                  <div className="relative">
                    <img
                      src={selectedAvatar}
                      alt="Avatar preview"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-2 ring-casino-gold shadow-gold"
                    />
                    <span className="absolute -bottom-1 -right-1 bg-casino-gold text-slate-950 text-[9px] font-bold rounded-full px-1.5 py-0.5 shadow">
                      {authMethod === 'guest' ? 'GUEST' : 'VIP'}
                    </span>
                  </div>

                  <div>
                    <div className="flex items-center justify-center sm:justify-start gap-2 flex-wrap">
                      <span className="font-bold text-base sm:text-lg text-white">{alias || 'Player'}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-casino-gold/15 text-casino-gold border border-casino-gold/30 capitalize">
                        {gender}
                      </span>
                    </div>
                    <div className="text-xs text-slate-400 mt-1">
                      {authMethod === 'google' && `Google Account: ${email || alias}`}
                      {authMethod === 'email' && `Email Account: ${email || alias}`}
                      {authMethod === 'phone' && `Verified Phone: ${phone}`}
                      {authMethod === 'guest' && `Temporary Guest Session (${guestGamesPlayed}/2 free games)`}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={generateRandomGuest}
                  className="px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/15 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition"
                >
                  <Dice5 className="w-4 h-4 text-casino-gold" />
                  <span>Randomize</span>
                </button>
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-casino-gold font-semibold mb-1.5">
                  Display Alias
                </label>
                <input
                  type="text"
                  value={alias}
                  onChange={(e) => setAlias(e.target.value)}
                  maxLength={25}
                  placeholder="Enter your table alias"
                  className="w-full bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl px-4 py-2.5 text-white placeholder-slate-500 text-sm focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs uppercase tracking-wider text-casino-gold font-semibold mb-1.5">
                  Portrait Collection
                </label>
                <div className="grid grid-cols-2 gap-3 bg-black/50 p-1.5 rounded-xl border border-white/10">
                  <button
                    type="button"
                    onClick={() => handleGenderSwitch('male')}
                    className={`py-2 px-4 rounded-lg text-xs font-bold transition ${
                      gender === 'male'
                        ? 'bg-casino-gold text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Male Portraits
                  </button>
                  <button
                    type="button"
                    onClick={() => handleGenderSwitch('female')}
                    className={`py-2 px-4 rounded-lg text-xs font-bold transition ${
                      gender === 'female'
                        ? 'bg-casino-gold text-slate-950 shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Female Portraits
                  </button>
                </div>
              </div>

              <div>
                <div className="grid grid-cols-4 sm:grid-cols-8 gap-2.5 bg-black/40 p-3 rounded-xl border border-white/10">
                  {currentAvatars.map((url, idx) => {
                    const isSelected = selectedAvatar === url;
                    return (
                      <button
                        key={url}
                        type="button"
                        onClick={() => setSelectedAvatar(url)}
                        className={`group relative rounded-xl p-1 transition flex flex-col items-center ${
                          isSelected
                            ? 'ring-2 ring-amber-400 bg-amber-400/15'
                            : 'hover:bg-white/5 opacity-75 hover:opacity-100'
                        }`}
                      >
                        <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-full overflow-hidden border border-casino-gold/40">
                          <img src={url} alt={`Avatar ${idx + 1}`} className="w-full h-full object-cover" />
                        </div>
                        {isSelected && (
                          <div className="absolute top-1 right-1 w-4 h-4 bg-amber-400 rounded-full flex items-center justify-center">
                            <Check className="w-2.5 h-2.5 text-slate-950" />
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: SIGN-IN & SECURITY */}
          {activeTab === 'auth' && (
            <div className="space-y-5">
              {/* Account Status & Sign Out */}
              <div className="bg-black/40 p-4 rounded-2xl border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-sm font-bold text-white">Active Session</h4>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {authMethod === 'google' && `Google Account: ${email}`}
                    {authMethod === 'email' && `Email Account: ${email}`}
                    {authMethod === 'phone' && `Phone Account: ${phone}`}
                    {authMethod === 'guest' && `Guest Session (${guestGamesPlayed}/2 games played)`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={isLoading}
                  className="px-3.5 py-2 bg-red-950/80 hover:bg-red-900 border border-red-500/50 text-red-200 text-xs rounded-xl font-semibold flex items-center justify-center gap-1.5 transition"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>

              {/* 1. Google Sign-In */}
              <div className="bg-black/35 p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3">
                <h4 className="font-bold text-sm text-white">Google Single Sign-On</h4>
                <p className="text-xs text-slate-400">
                  Verify with your Google account to sync your alias, portrait, and leaderboard record across devices.
                </p>
                <button
                  type="button"
                  disabled={isLoading}
                  onClick={handleOfficialGoogleSignIn}
                  className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-slate-100 disabled:opacity-60 text-slate-900 font-bold text-xs flex items-center justify-center gap-2.5 transition shadow"
                >
                  <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.8-2.4 3.66v3.05h3.88c2.27-2.09 3.66-5.17 3.66-9.15z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.94H1.26v3.15C3.26 21.36 7.36 24 12 24z" />
                    <path fill="#FBBC05" d="M5.28 14.26c-.25-.72-.38-1.49-.38-2.26s.13-1.54.38-2.26V6.59H1.26C.46 8.19 0 9.99 0 12s.46 3.81 1.26 5.41l4.02-3.15z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.36 0 3.26 2.64 1.26 6.59l4.02 3.15c.95-2.84 3.6-4.99 6.72-4.99z" />
                  </svg>
                  <span>
                    {authMethod === 'google' ? `Connected as ${email || alias}` : 'Sign in with Google'}
                  </span>
                </button>
              </div>

              {/* 2. Email & Password Login / Registration */}
              <div className="bg-black/35 p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-casino-gold" />
                    <h4 className="font-bold text-sm text-white">Email & Password</h4>
                  </div>
                  <div className="flex bg-black/50 rounded-lg p-0.5 border border-white/10 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setEmailMode('signin')}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        emailMode === 'signin' ? 'bg-casino-gold text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setEmailMode('signup')}
                      className={`px-2.5 py-1 rounded-md font-semibold ${
                        emailMode === 'signup' ? 'bg-casino-gold text-slate-950' : 'text-slate-400'
                      }`}
                    >
                      Create Account
                    </button>
                  </div>
                </div>

                <form onSubmit={handleEmailAuth} className="space-y-2.5">
                  {emailMode === 'signup' && (
                    <input
                      type="text"
                      value={emailAliasInput}
                      onChange={(e) => setEmailAliasInput(e.target.value)}
                      placeholder="Display Alias (optional)"
                      maxLength={25}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-casino-gold"
                    />
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <input
                      type={emailMode === 'signup' ? 'email' : 'text'}
                      required
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder={emailMode === 'signup' ? 'you@example.com' : 'Email, phone, or alias'}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-casino-gold"
                    />
                    <input
                      type="password"
                      required
                      minLength={emailMode === 'signup' ? 8 : 4}
                      value={emailPasswordInput}
                      onChange={(e) => setEmailPasswordInput(e.target.value)}
                      placeholder={emailMode === 'signup' ? 'Password (min 8 chars)' : 'Password'}
                      className="w-full bg-black/50 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-casino-gold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="px-4 py-2 bg-white/10 hover:bg-white/15 border border-casino-gold/40 text-casino-gold rounded-xl text-xs font-bold transition"
                  >
                    {emailMode === 'signup' ? 'Register Email Account' : 'Sign In with Password'}
                  </button>
                </form>
              </div>

              {/* 3. Phone Verification (6-Digit OTP) */}
              <div className="bg-black/35 p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-casino-gold" />
                  <h4 className="font-bold text-sm text-white">Phone Number Verification</h4>
                </div>
                {!showPhoneOtp ? (
                  <form onSubmit={handleSendPhoneOtp} className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="tel"
                      value={phoneInput}
                      onChange={(e) => setPhoneInput(e.target.value)}
                      placeholder="e.g. +92 300 1234567"
                      className="flex-1 bg-black/50 border border-white/15 focus:border-casino-gold rounded-xl px-3.5 py-2 text-xs text-white placeholder-slate-500 focus:outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isLoading}
                      className="px-4 py-2 bg-white/10 hover:bg-white/15 text-xs font-semibold rounded-xl text-slate-200 border border-white/15 transition"
                    >
                      Send 6-Digit Code
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleVerifyPhoneOtp} className="bg-black/45 p-3.5 rounded-xl border border-amber-500/40 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-amber-200">
                      <span>Code requested for <strong>{phoneInput}</strong></span>
                      {previewOtpCode && (
                        <span className="font-mono text-amber-300 bg-amber-950/70 px-2 py-0.5 rounded border border-amber-500/40">
                          Preview Code: {previewOtpCode}
                        </span>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={verificationCode}
                        onChange={(e) => setVerificationCode(e.target.value)}
                        placeholder="6-digit OTP"
                        maxLength={6}
                        className="flex-1 bg-black border border-white/15 rounded-lg px-3 py-2 text-xs font-mono tracking-widest text-white focus:outline-none focus:border-casino-gold"
                      />
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="px-4 py-2 bg-casino-gold text-slate-950 font-bold text-xs rounded-lg hover:brightness-110 transition"
                      >
                        Verify
                      </button>
                      <button
                        type="button"
                        onClick={() => setShowPhoneOtp(false)}
                        className="px-3 py-2 bg-white/10 text-slate-300 text-xs rounded-lg"
                      >
                        Back
                      </button>
                    </div>
                  </form>
                )}
              </div>

              {/* 4. Set Password for Verified Accounts */}
              {authMethod !== 'guest' && (
                <div className="bg-black/35 p-4 sm:p-5 rounded-2xl border border-white/10 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <KeyRound className="w-4 h-4 text-casino-gold" />
                      <h4 className="font-bold text-sm text-white">Account Password</h4>
                    </div>
                    {hasPassword && (
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-300 border border-emerald-500/40">
                        Password Configured
                      </span>
                    )}
                  </div>
                  <form onSubmit={handleSavePassword} className="space-y-2.5">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="relative">
                        <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                        <input
                          type="password"
                          minLength={8}
                          value={newPassword}
                          onChange={(e) => setNewPassword(e.target.value)}
                          placeholder="New password (min 8 chars)"
                          className="w-full bg-black/50 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-casino-gold"
                        />
                      </div>
                      <div className="relative">
                        <Lock className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-3" />
                        <input
                          type="password"
                          minLength={8}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm password"
                          className="w-full bg-black/50 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-casino-gold"
                        />
                      </div>
                    </div>
                    <button
                      type="submit"
                      disabled={isLoading || !newPassword}
                      className="px-4 py-2 bg-white/10 hover:bg-white/15 text-casino-gold border border-casino-gold/40 rounded-xl text-xs font-bold transition"
                    >
                      {hasPassword ? 'Update Password' : 'Save Password'}
                    </button>
                  </form>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MATCH STATS */}
          {activeTab === 'stats' && (
            <div className="space-y-5">
              <div className="bg-black/40 p-5 rounded-2xl border border-casino-gold/30 flex items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="p-3 rounded-2xl bg-casino-gold/15 border border-casino-gold/40">
                    <Trophy className="w-7 h-7 text-casino-gold" />
                  </div>
                  <div>
                    <h3 className="font-display font-bold text-lg text-gold-gradient">
                      Career Card Record
                    </h3>
                    <p className="text-xs text-slate-400">
                      Synchronized automatically at the end of every finished round
                    </p>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-xs text-slate-400 block">Safe Rate</span>
                  <span className="font-mono font-bold text-xl text-emerald-400">
                    {gamesPlayed > 0 ? Math.round((gamesWon / gamesPlayed) * 100) : 0}%
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-black/40 p-4 rounded-xl border border-white/10 text-center">
                  <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider block">
                    Matches
                  </span>
                  <span className="text-2xl font-mono font-bold text-white mt-1 block">{gamesPlayed}</span>
                </div>
                <div className="bg-black/40 p-4 rounded-xl border border-white/10 text-center">
                  <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider block">
                    Safe Escapes
                  </span>
                  <span className="text-2xl font-mono font-bold text-emerald-400 mt-1 block">{gamesWon}</span>
                </div>
                <div className="bg-black/40 p-4 rounded-xl border border-white/10 text-center">
                  <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider block">
                    Bhabhi Losses
                  </span>
                  <span className="text-2xl font-mono font-bold text-rose-400 mt-1 block">{bhabhiCount}</span>
                </div>
                <div className="bg-black/40 p-4 rounded-xl border border-white/10 text-center">
                  <span className="text-slate-400 text-[11px] font-semibold uppercase tracking-wider block">
                    Guest Quota
                  </span>
                  <span className="text-2xl font-mono font-bold text-amber-300 mt-1 block">
                    {authMethod === 'guest' ? `${guestGamesPlayed}/2` : 'Unlimited'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-white/10 bg-black/45 flex items-center justify-between gap-2">
          <div className="text-xs text-slate-400 hidden sm:block truncate">
            {authMethod === 'guest' ? (
              <span>Guest trial: {Math.max(0, 2 - guestGamesPlayed)} free matches remaining</span>
            ) : (
              <span className="text-emerald-400 font-medium">Account synced across devices</span>
            )}
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 bg-white/10 hover:bg-white/15 text-slate-200 font-semibold rounded-xl text-xs transition"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="flex-1 sm:flex-initial px-5 py-2 bg-gradient-to-r from-amber-400 via-yellow-400 to-amber-500 text-slate-950 font-bold rounded-xl text-xs uppercase tracking-wider shadow-gold hover:brightness-110 transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-slate-950 shrink-0" />
              <span>Save Profile</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
