import { NextResponse } from 'next/server';
import { RoomManager, activeRooms } from '@/lib/game/room-manager';
import { db } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action;

    if (action === 'UPDATE_PROFILE' && body.roomId && body.playerId) {
      await RoomManager.ensureSession(body.roomId);
      const state = RoomManager.updatePlayerProfile(
        body.roomId,
        body.playerId,
        body.playerName,
        body.avatarUrl
      );
      return NextResponse.json({ success: true, state });
    }

    if (action === 'SET_MAX_PLAYERS' && body.roomId && body.playerId && body.maxPlayers) {
      const res = await RoomManager.setMaxPlayers(
        body.roomId,
        body.playerId,
        Number(body.maxPlayers)
      );
      return NextResponse.json(res, { status: res.success ? 200 : 403 });
    }

    const roomCode = (
      body.roomCode || Math.random().toString(36).substring(2, 8)
    )
      .toString()
      .trim()
      .toUpperCase();
    const roomId = 'room_' + roomCode.toLowerCase();
    const playerId = body.playerId;
    const playerName = body.playerName || 'Player';
    const avatarUrl = body.avatarUrl;
    const maxPlayers =
      body.maxPlayers && Number(body.maxPlayers) >= 2 && Number(body.maxPlayers) <= 8
        ? Number(body.maxPlayers)
        : 4;

    const session = await RoomManager.ensureSession(roomId, roomCode, maxPlayers);
    if (session.playersPrivate.size === 0) {
      if (body.deckType === 'double' || body.deckType === 'single') {
        session.state.deckType = body.deckType;
      }
      if (body.botSpeed && ['fast', 'normal', 'relaxed'].includes(body.botSpeed)) {
        session.state.botSpeed = body.botSpeed;
      }
      if (body.botDifficulty && ['novice', 'pro', 'shark'].includes(body.botDifficulty)) {
        session.state.botDifficulty = body.botDifficulty;
      }
      if (
        typeof body.turnSecondsLimit === 'number' &&
        [0, 15, 30].includes(body.turnSecondsLimit)
      ) {
        session.state.turnSecondsLimit = body.turnSecondsLimit;
      }
      session.state.maxPlayers = maxPlayers;
    }

    let playerState = session.state;
    if (playerId) {
      const joinRes = RoomManager.joinOrReconnectPlayer(roomId, playerId, playerName, avatarUrl);
      if (!joinRes.success) {
        return NextResponse.json(
          { success: false, error: joinRes.error },
          { status: 403 }
        );
      }
      playerState = joinRes.state;
    }

    await RoomManager.persistToDb(session);

    return NextResponse.json({
      success: true,
      roomId,
      roomCode,
      state: playerState,
    });
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const url = new URL(req.url);

  const checkCode = url.searchParams.get('checkCode');
  if (checkCode) {
    const cleanCode = checkCode.trim().toUpperCase();
    const testRoomId = 'room_' + cleanCode.toLowerCase();

    let session = activeRooms.get(testRoomId) || activeRooms.get(cleanCode);
    if (!session && db) {
      session = (await RoomManager.loadSessionFromDb(cleanCode)) || undefined;
    }

    if (session) {
      return NextResponse.json({
        success: true,
        exists: true,
        roomId: session.state.roomId,
        roomCode: session.state.roomCode,
        status: session.state.status,
        playerCount: session.state.players.length,
        maxPlayers: session.state.maxPlayers,
        roundNumber: session.state.roundNumber,
      });
    }

    return NextResponse.json({
      success: true,
      exists: false,
      roomCode: cleanCode,
    });
  }

  const roomId = url.searchParams.get('roomId');
  const playerId = url.searchParams.get('playerId');
  const playerName = url.searchParams.get('playerName');
  const avatarUrl = url.searchParams.get('avatarUrl') || undefined;

  if (!roomId) {
    return NextResponse.json({ error: 'roomId required' }, { status: 400 });
  }

  const session = await RoomManager.ensureSession(roomId);

  let state = session.state;
  if (playerId && playerName) {
    const joinRes = RoomManager.joinOrReconnectPlayer(roomId, playerId, playerName, avatarUrl);
    if (!joinRes.success) {
      return NextResponse.json(
        { success: false, error: joinRes.error },
        { status: 403 }
      );
    }
    state = joinRes.state;
  } else if (playerId) {
    state = RoomManager.getPlayerState(session, playerId);
  }

  return NextResponse.json({
    success: true,
    state,
  });
}
