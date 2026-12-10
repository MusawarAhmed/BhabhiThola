'use client';

import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  onAuthStateChanged,
  signOut,
  type User,
} from 'firebase/auth';
import firebaseConfig from '@/firebase-applet-config.json';

export const SCOPES = [
  'https://www.googleapis.com/auth/userinfo.email',
  'https://www.googleapis.com/auth/userinfo.profile',
];

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
provider.setCustomParameters({ prompt: 'select_account' });

// Cache OAuth & API session tokens strictly in memory (never in localStorage/sessionStorage)
let cachedAccessToken: string | null = null;
let cachedSessionToken: string | null = null;

export function setAuthSessionToken(token: string | null) {
  cachedSessionToken = token;
}

export function getAuthSessionToken(): string | null {
  return cachedSessionToken;
}

export function getAuthHeaders(): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (cachedSessionToken) {
    headers['Authorization'] = `Bearer ${cachedSessionToken}`;
  }
  return headers;
}

export function initGoogleAuthListener(
  onSignedIn?: (user: User, token: string | null) => void,
  onSignedOut?: () => void
) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      onSignedIn?.(user, cachedAccessToken);
    } else {
      cachedAccessToken = null;
      onSignedOut?.();
    }
  });
}

export function getGoogleAccessToken(): string | null {
  return cachedAccessToken;
}

export interface GoogleAuthSyncResult {
  id: string;
  alias: string;
  avatarUrl: string;
  gender: 'male' | 'female';
  authProvider: 'google';
  email: string;
  identifier: string;
  gamesPlayed: number;
  gamesWon: number;
  bhabhiCount: number;
  guestGamesPlayed: number;
  hasPassword?: boolean;
  isVerified: boolean;
}

export async function signInWithGooglePopup(
  fallbackGender: 'male' | 'female' = 'male',
  fallbackAvatar = '/avatars/male_m1.jpg'
): Promise<GoogleAuthSyncResult> {
  const result = await signInWithPopup(auth, provider);
  const credential = GoogleAuthProvider.credentialFromResult(result);
  cachedAccessToken = credential?.accessToken ?? null;

  const user = result.user;
  const email = user.email;
  if (!email) {
    throw new Error('Google account did not return an email address.');
  }

  const idToken = await user.getIdToken();

  const res = await fetch('/api/auth', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    credentials: 'include',
    body: JSON.stringify({
      action: 'GOOGLE_SIGN_IN',
      idToken,
      gender: fallbackGender,
      avatarUrl: user.photoURL || fallbackAvatar,
    }),
  });

  const data = await res.json();
  if (!res.ok || !data.success || !data.user) {
    throw new Error(data.error || 'Failed to verify Google sign-in.');
  }

  if (data.sessionToken) {
    setAuthSessionToken(data.sessionToken);
  }

  const u = data.user;
  return {
    id: u.id,
    alias: u.alias || user.displayName || email.split('@')[0],
    avatarUrl: u.avatarUrl || user.photoURL || fallbackAvatar,
    gender: (u.gender as 'male' | 'female') || fallbackGender,
    authProvider: 'google',
    email: u.email || email,
    identifier: u.email || email,
    gamesPlayed: u.gamesPlayed || 0,
    gamesWon: u.gamesWon || 0,
    bhabhiCount: u.bhabhiCount || 0,
    guestGamesPlayed: 0,
    hasPassword: Boolean(u.hasPassword),
    isVerified: true,
  };
}

export async function signOutGoogle(): Promise<void> {
  cachedAccessToken = null;
  cachedSessionToken = null;
  try {
    await fetch('/api/auth', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ action: 'LOGOUT' }),
    });
  } catch {}
  try {
    await signOut(auth);
  } catch {}
}
