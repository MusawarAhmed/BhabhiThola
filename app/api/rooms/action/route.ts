import { NextResponse } from 'next/server';
import { RoomManager } from '@/lib/game/room-manager';

export const dynamic = 'force-dynamic';

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const { roomId, playerId, type, cardId, chatText, isReaction } = body;

    if (!roomId || !playerId || !type) {
      return NextResponse.json({ success: false, error: 'Missing roomId, playerId or type' }, { status: 400 });
    }

    const session = await RoomManager.ensureSession(roomId);

    switch (type) {
      case 'START_GAME': {
        const res = await RoomManager.startGame(roomId, playerId);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'PLAY_CARD': {
        if (!cardId) {
          return NextResponse.json({ success: false, error: 'cardId required' }, { status: 400 });
        }
        const res = await RoomManager.playCard(roomId, playerId, cardId);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 400 }
        );
      }

      case 'ADD_BOT': {
        const res = await RoomManager.addBotPlayer(roomId, playerId);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'RESET_GAME': {
        const res = await RoomManager.resetGame(roomId, playerId);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'START_NEXT_ROUND': {
        const res = await RoomManager.startNextRound(roomId, playerId);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'SET_DECK_TYPE': {
        const { deckType } = body;
        const res = await RoomManager.setDeckType(roomId, playerId, deckType || 'single');
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'SET_MAX_PLAYERS': {
        const { maxPlayers } = body;
        const res = await RoomManager.setMaxPlayers(roomId, playerId, Number(maxPlayers) || 4);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'SET_TABLE_OPTIONS': {
        const res = await RoomManager.setTableOptions(roomId, playerId, {
          botSpeed: body.botSpeed,
          botDifficulty: body.botDifficulty,
          turnSecondsLimit:
            typeof body.turnSecondsLimit === 'number' ? body.turnSecondsLimit : undefined,
        });
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 403 }
        );
      }

      case 'TOGGLE_REMATCH_READY': {
        const res = await RoomManager.toggleRematchReady(roomId, playerId);
        return NextResponse.json(
          {
            success: res.success,
            error: res.error,
            state: RoomManager.getPlayerState(session, playerId),
          },
          { status: res.success ? 200 : 400 }
        );
      }

      case 'UPDATE_PROFILE': {
        const { playerName, playerAvatar } = body;
        const state = RoomManager.updatePlayerProfile(
          roomId,
          playerId,
          playerName || 'Player',
          playerAvatar
        );
        return NextResponse.json({
          success: true,
          state,
        });
      }

      case 'LEAVE_ROOM': {
        await RoomManager.leaveRoom(roomId, playerId);
        return NextResponse.json({ success: true });
      }

      case 'SEND_CHAT': {
        if (!chatText) {
          return NextResponse.json({ success: false, error: 'chatText required' }, { status: 400 });
        }
        const msg = RoomManager.sendChatMessage(roomId, playerId, chatText, Boolean(isReaction));
        return NextResponse.json({
          success: true,
          chatMessage: msg,
          state: RoomManager.getPlayerState(session, playerId),
        });
      }

      default:
        return NextResponse.json({ success: false, error: 'Unknown action type' }, { status: 400 });
    }
  } catch (error: any) {
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
