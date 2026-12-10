import { NextResponse } from 'next/server';
import { db, ensureTablesExist } from '@/lib/db';
import { users, rooms, type DbUser } from '@/lib/db/schema';
import { desc } from 'drizzle-orm';
import { activeRooms } from '@/lib/game/room-manager';

export const dynamic = 'force-dynamic';

declare global {
  // eslint-disable-next-line no-var
  var __bhabhi_users: Map<string, DbUser> | undefined;
}

export interface PublicChampionEntry {
  id: string;
  alias: string;
  avatarUrl: string;
  authProvider: string;
  gamesPlayed: number;
  gamesWon: number;
  bhabhiCount: number;
  winRate: number;
}

export interface RecentMatchEntry {
  roomId: string;
  roomCode: string;
  bhabhiName: string;
  playerCount: number;
  deckType: string;
  roundNumber: number;
  updatedAt: string;
}

export async function GET() {
  try {
    await ensureTablesExist();

    const userMap = new Map<string, DbUser>();

    // Load from global in-memory store
    if (globalThis.__bhabhi_users) {
      for (const [id, u] of globalThis.__bhabhi_users.entries()) {
        userMap.set(id, u);
      }
    }

    // Merge persistent DB users
    if (db) {
      try {
        const dbUsers = await db
          .select()
          .from(users)
          .orderBy(desc(users.gamesWon), desc(users.gamesPlayed))
          .limit(50);
        for (const u of dbUsers) {
          userMap.set(u.id, u);
        }
      } catch (err) {
        console.warn('Leaderboard DB users fallback:', err);
      }
    }

    // Sanitize strictly to public fields (never expose email, phone, or passwordHash)
    const allPublic: PublicChampionEntry[] = Array.from(userMap.values())
      .filter((u) => (u.gamesPlayed || 0) > 0)
      .map((u) => {
        const played = u.gamesPlayed || 0;
        const won = u.gamesWon || 0;
        return {
          id: u.id,
          alias: u.alias || 'Player',
          avatarUrl: u.avatarUrl || '/avatars/male_m1.jpg',
          authProvider: u.authProvider || 'guest',
          gamesPlayed: played,
          gamesWon: won,
          bhabhiCount: u.bhabhiCount || 0,
          winRate: played > 0 ? Math.round((won / played) * 100) : 0,
        };
      });

    const topChampions = [...allPublic]
      .sort((a, b) => b.gamesWon - a.gamesWon || b.winRate - a.winRate || a.bhabhiCount - b.bhabhiCount)
      .slice(0, 15);

    const bhabhiHall = [...allPublic]
      .filter((u) => u.bhabhiCount > 0)
      .sort((a, b) => b.bhabhiCount - a.bhabhiCount || a.winRate - b.winRate)
      .slice(0, 15);

    const recentMatchesMap = new Map<string, RecentMatchEntry>();

    // In-memory active rooms with completed rounds
    for (const session of activeRooms.values()) {
      const s = session.state;
      if (s.status === 'game_over' || s.lastRoundBhabhiId) {
        const bhabhiId = s.bhabhiPlayerId || s.lastRoundBhabhiId;
        const bhabhiPlayer = s.players.find((p) => p.id === bhabhiId);
        recentMatchesMap.set(s.roomId, {
          roomId: s.roomId,
          roomCode: s.roomCode,
          bhabhiName: bhabhiPlayer?.name || 'Bhabhi',
          playerCount: s.players.length,
          deckType: s.deckType === 'double' ? '104 Cards' : '52 Cards',
          roundNumber: s.roundNumber || 1,
          updatedAt: new Date().toISOString(),
        });
      }
    }

    // DB completed rooms
    if (db) {
      try {
        const dbRooms = await db
          .select()
          .from(rooms)
          .orderBy(desc(rooms.updatedAt))
          .limit(20);
        for (const r of dbRooms) {
          if (r.status === 'game_over' || r.bhabhiPlayerId) {
            const statePlayers: any[] = Array.isArray(r.stateJson?.players) ? r.stateJson.players : [];
            const bhabhiPlayer = statePlayers.find((p) => p.id === r.bhabhiPlayerId);
            recentMatchesMap.set(r.id, {
              roomId: r.id,
              roomCode: r.code,
              bhabhiName: bhabhiPlayer?.name || 'Declared',
              playerCount: statePlayers.length || r.maxPlayers || 4,
              deckType: r.stateJson?.deckType === 'double' ? '104 Cards' : '52 Cards',
              roundNumber: r.stateJson?.roundNumber || 1,
              updatedAt: (r.updatedAt || new Date()).toISOString(),
            });
          }
        }
      } catch (err) {
        console.warn('Leaderboard DB rooms fallback:', err);
      }
    }

    const recentMatches = Array.from(recentMatchesMap.values())
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 12);

    return NextResponse.json({
      success: true,
      topChampions,
      bhabhiHall,
      recentMatches,
    });
  } catch {
    return NextResponse.json({
      success: true,
      topChampions: [],
      bhabhiHall: [],
      recentMatches: [],
    });
  }
}
