'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { Lobby } from '@/components/Lobby';
import { GameTable } from '@/components/GameTable';
import { getAuthHeaders, signOutGoogle } from '@/lib/auth/google-client';
import { UserProfile } from '@/components/ProfileModal';

export default function Page() {
  const [inRoom, setInRoom] = useState(false);
  const [roomId, setRoomId] = useState('');
  const [roomCode, setRoomCode] = useState('');
  const [initialRoomCode, setInitialRoomCode] = useState('');
  const [playerId, setPlayerId] = useState('');
  const [playerName, setPlayerName] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');

  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const roomParam = searchParams.get('join') || searchParams.get('room');
    if (roomParam) {
      const upper = roomParam.trim().toUpperCase().slice(0, 6);
      setInitialRoomCode(upper);
      setRoomCode(upper);
    }

    // Restore local profile ID first so UI never flashes stale guest IDs
    let resolvedId = '';
    try {
      const storedProfile = localStorage.getItem('bhabhi_user_profile');
      if (storedProfile) {
        const parsed = JSON.parse(storedProfile) as UserProfile;
        if (parsed.id) {
          resolvedId = parsed.id;
          if (parsed.alias) setPlayerName(parsed.alias);
          if (parsed.avatarUrl) setAvatarUrl(parsed.avatarUrl);
        }
      }
    } catch {}

    if (!resolvedId) {
      resolvedId = sessionStorage.getItem('bhabhi_player_id') || '';
    }
    if (resolvedId) {
      setPlayerId(resolvedId);
    }

    // Verify real server session (cookie/Bearer) cleanly
    fetch('/api/auth', {
      headers: getAuthHeaders(),
      credentials: 'include',
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && data.authenticated && data.user) {
          const u = data.user;
          setPlayerId(u.id);
          setPlayerName(u.alias);
          setAvatarUrl(u.avatarUrl);
          sessionStorage.setItem('bhabhi_player_id', u.id);
          const mergedProfile: UserProfile = {
            id: u.id,
            alias: u.alias,
            avatarUrl: u.avatarUrl,
            gender: u.gender || 'male',
            authProvider: u.authProvider || 'guest',
            email: u.email || undefined,
            phone: u.phone || undefined,
            identifier: u.email || u.phone || undefined,
            gamesPlayed: u.gamesPlayed || 0,
            gamesWon: u.gamesWon || 0,
            bhabhiCount: u.bhabhiCount || 0,
            guestGamesPlayed: u.guestGamesPlayed || 0,
            hasPassword: Boolean(u.hasPassword),
            isVerified: Boolean(u.isVerified),
          };
          localStorage.setItem('bhabhi_user_profile', JSON.stringify(mergedProfile));
          localStorage.setItem('bhabhi_auth_chosen', u.authProvider || 'guest');
        }
      })
      .catch(() => {});
  }, []);

  const handleIdentityChange = useCallback((nextId: string, nextName?: string, nextAvatar?: string) => {
    if (nextId) {
      setPlayerId(nextId);
      sessionStorage.setItem('bhabhi_player_id', nextId);
    }
    if (nextName) setPlayerName(nextName);
    if (nextAvatar) setAvatarUrl(nextAvatar);
  }, []);

  const handleJoinRoom = (rId: string, name: string, code: string, avatar?: string) => {
    setRoomId(rId);
    setPlayerName(name);
    setRoomCode(code);
    if (avatar) setAvatarUrl(avatar);
    setInRoom(true);
  };

  const handleLeaveRoom = useCallback(async () => {
    const activeRoomId = roomId;
    const activePlayerId = playerId;
    setInRoom(false);
    setRoomId('');

    if (activeRoomId && activePlayerId) {
      fetch('/api/rooms/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          roomId: activeRoomId,
          playerId: activePlayerId,
          type: 'LEAVE_ROOM',
        }),
      }).catch(() => {});
    }
  }, [roomId, playerId]);

  const handleFullLogout = useCallback(async () => {
    await handleLeaveRoom();
    await signOutGoogle();
    try {
      localStorage.removeItem('bhabhi_user_profile');
      localStorage.removeItem('bhabhi_auth_chosen');
      sessionStorage.removeItem('bhabhi_player_id');
    } catch {}
    setPlayerId('');
    setPlayerName('');
    setAvatarUrl('');
  }, [handleLeaveRoom]);

  if (!inRoom) {
    return (
      <Lobby
        playerId={playerId}
        initialRoomCode={initialRoomCode}
        onJoinRoom={handleJoinRoom}
        onIdentityChange={handleIdentityChange}
        onLogout={handleFullLogout}
      />
    );
  }

  return (
    <GameTable
      roomId={roomId}
      roomCode={roomCode}
      playerId={playerId}
      playerName={playerName}
      playerAvatar={avatarUrl}
      onLeave={handleLeaveRoom}
      onLogout={handleFullLogout}
      onIdentityChange={handleIdentityChange}
    />
  );
}
