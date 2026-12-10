import { upgradeWebSocket } from '@vercel/functions';
import { RoomManager } from '@/lib/game/room-manager';
import type { ClientMessage } from '@/lib/types/game';
import type { WebSocket } from 'ws';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const url = new URL(req.url);
  const roomId = url.searchParams.get('roomId');
  const playerId = url.searchParams.get('playerId');
  const playerName = url.searchParams.get('playerName') || 'Player';
  const avatarUrl = url.searchParams.get('avatarUrl') || undefined;

  if (!roomId || !playerId) {
    return new Response('Missing roomId or playerId query parameters', { status: 400 });
  }

  await RoomManager.ensureSession(roomId);

  try {
    return upgradeWebSocket((ws: WebSocket) => {
      RoomManager.registerClient(roomId, playerId, playerName, ws, avatarUrl);

      ws.on('message', async (data) => {
        try {
          const message: ClientMessage = JSON.parse(data.toString());

          switch (message.type) {
            case 'START_GAME': {
              const res = await RoomManager.startGame(message.roomId, playerId);
              if (!res.success && res.error) {
                ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
              }
              break;
            }

            case 'PLAY_CARD':
              if (message.cardId) {
                const res = await RoomManager.playCard(message.roomId, playerId, message.cardId);
                if (!res.success) {
                  ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
                }
              }
              break;

            case 'RESET_GAME': {
              const res = await RoomManager.resetGame(message.roomId, playerId);
              if (!res.success && res.error) {
                ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
              }
              break;
            }

            case 'START_NEXT_ROUND': {
              const res = await RoomManager.startNextRound(message.roomId, playerId);
              if (!res.success && res.error) {
                ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
              }
              break;
            }

            case 'ADD_BOT': {
              const res = await RoomManager.addBotPlayer(message.roomId, playerId);
              if (!res.success && res.error) {
                ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
              }
              break;
            }

            case 'SET_MAX_PLAYERS':
              if (message.maxPlayers) {
                const res = await RoomManager.setMaxPlayers(
                  message.roomId,
                  playerId,
                  message.maxPlayers
                );
                if (!res.success && res.error) {
                  ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
                }
              }
              break;

            case 'UPDATE_PROFILE':
              if (message.playerName) {
                RoomManager.updatePlayerProfile(
                  message.roomId,
                  playerId,
                  message.playerName,
                  message.playerAvatar
                );
              }
              break;

            case 'SEND_CHAT':
              if (message.chatText) {
                RoomManager.sendChatMessage(message.roomId, playerId, message.chatText);
              }
              break;

            case 'SET_DECK_TYPE':
              if (message.deckType) {
                const res = await RoomManager.setDeckType(
                  message.roomId,
                  playerId,
                  message.deckType
                );
                if (!res.success && res.error) {
                  ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
                }
              }
              break;

            case 'SET_TABLE_OPTIONS': {
              const res = await RoomManager.setTableOptions(message.roomId, playerId, {
                botSpeed: message.botSpeed,
                botDifficulty: message.botDifficulty,
                turnSecondsLimit: message.turnSecondsLimit,
              });
              if (!res.success && res.error) {
                ws.send(JSON.stringify({ type: 'ERROR', message: res.error }));
              }
              break;
            }

            case 'TOGGLE_REMATCH_READY': {
              await RoomManager.toggleRematchReady(message.roomId, playerId);
              break;
            }

            case 'LEAVE_ROOM':
              await RoomManager.leaveRoom(message.roomId, playerId);
              break;

            case 'PING':
              ws.send(JSON.stringify({ type: 'PONG' }));
              break;
          }
        } catch (err) {
          console.error('Error processing WS message:', err);
        }
      });

      ws.on('close', () => {
        RoomManager.unregisterClient(roomId, playerId);
      });

      ws.on('error', (err) => {
        console.error('WebSocket connection error:', err);
        RoomManager.unregisterClient(roomId, playerId);
      });
    });
  } catch {
    return new Response(
      JSON.stringify({
        status: 'fallback',
        message: 'Using SSE/HTTP real-time transport.',
      }),
      {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}
