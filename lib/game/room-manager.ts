import type { WebSocket } from 'ws';
import {
  GameState,
  PlayedCard,
  PlayerPrivate,
  ChatMessage,
  ServerMessage,
  Card,
  BotSpeed,
  BotDifficulty,
} from '../types/game';
import {
  dealCards,
  findAceOfSpadesHolder,
  canPlayCard,
  evaluateTrick,
  getNextClockwiseLead,
  sortHand,
  getSmartBotMove,
  SUIT_SYMBOLS,
} from './engine';
import { db } from '../db';
import { rooms } from '../db/schema';
import { eq, or } from 'drizzle-orm';

interface RoomSession {
  state: GameState;
  playersPrivate: Map<string, PlayerPrivate>;
  clients: Map<string, WebSocket>;
  sseClients: Map<string, (msg: ServerMessage) => void>;
  dealEpoch: number;
  playedCardsHistory: Card[];
}

declare global {
  // eslint-disable-next-line no-var
  var __bhabhi_rooms: Map<string, RoomSession> | undefined;
}

export const activeRooms: Map<string, RoomSession> =
  globalThis.__bhabhi_rooms || (globalThis.__bhabhi_rooms = new Map());

export const AVATAR_PRESETS = [
  '/avatars/male_m1.jpg',
  '/avatars/female_f1.jpg',
  '/avatars/male_m2.jpg',
  '/avatars/female_f2.jpg',
  '/avatars/male_m3.jpg',
  '/avatars/female_f3.jpg',
  '/avatars/male_m4.jpg',
  '/avatars/female_f4.jpg',
];

export const BOT_NAMES = [
  'Zara',
  'Ahmed',
  'Ayesha',
  'Bilal',
  'Sarah',
  'Hamza',
  'Fatima',
  'Ali',
];

export const BOT_AVATARS = [
  '/avatars/female_f1.jpg',
  '/avatars/male_m1.jpg',
  '/avatars/female_f2.jpg',
  '/avatars/male_m2.jpg',
  '/avatars/female_f3.jpg',
  '/avatars/male_m3.jpg',
  '/avatars/female_f4.jpg',
  '/avatars/male_m4.jpg',
];

function formatTime(): string {
  const d = new Date();
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export class RoomManager {
  static async ensureSession(
    roomId: string,
    roomCode?: string,
    maxPlayers?: number
  ): Promise<RoomSession> {
    const cleanId = roomId.trim();
    let session = activeRooms.get(cleanId);

    if (!session && db) {
      session = (await this.loadSessionFromDb(cleanId)) || undefined;
    }

    if (!session) {
      session = this.getOrCreateSession(cleanId, roomCode, maxPlayers);
      await this.persistToDb(session);
    }

    return session;
  }

  static async loadSessionFromDb(roomIdOrCode: string): Promise<RoomSession | null> {
    if (!db) return null;
    try {
      const cleanInput = roomIdOrCode.trim();
      const codeOnly = cleanInput.replace(/^room_/i, '').toUpperCase();
      const idOnly = 'room_' + codeOnly.toLowerCase();

      const dbRoom = await db.query.rooms.findFirst({
        where: or(eq(rooms.id, idOnly), eq(rooms.code, codeOnly)),
      });

      if (!dbRoom) return null;

      let loadedState: GameState;
      if (dbRoom.stateJson) {
        loadedState = dbRoom.stateJson as GameState;
        loadedState.roomId = dbRoom.id;
        loadedState.roomCode = dbRoom.code;
      } else {
        loadedState = {
          roomId: dbRoom.id,
          roomCode: dbRoom.code,
          status: dbRoom.status as any,
          roundNumber: 1,
          maxRounds: 5,
          maxPlayers: dbRoom.maxPlayers || 4,
          currentTurnPlayerId: dbRoom.currentTurnPlayerId,
          leadPlayerId: dbRoom.leadPlayerId,
          suitLed: dbRoom.suitLed as any,
          currentTrick: dbRoom.currentTrick || [],
          discardPileCount: (dbRoom.discardPile as any[])?.length || 0,
          players: [],
          bhabhiPlayerId: dbRoom.bhabhiPlayerId,
          lastRoundBhabhiId: dbRoom.bhabhiPlayerId || null,
          rematchReadyPlayerIds: [],
          logs: dbRoom.logs || [],
          chatMessages: [],
          isFirstTrickOfGame: dbRoom.isFirstTrick,
          lastThola: null,
          deckType: 'single',
          botSpeed: 'normal',
          botDifficulty: 'pro',
          turnSecondsLimit: 15,
          isDealing: false,
          safePlayersOrder: [],
          brokenSuits: [],
        };
      }

      const playersPrivate = new Map<string, PlayerPrivate>();
      if (Array.isArray(dbRoom.playersData)) {
        for (const [pId, pData] of dbRoom.playersData) {
          if (pId && pData) {
            playersPrivate.set(pId, pData);
          }
        }
      }

      const existing = activeRooms.get(dbRoom.id);
      const session: RoomSession = {
        state: loadedState,
        playersPrivate,
        clients: existing ? existing.clients : new Map(),
        sseClients: existing ? existing.sseClients : new Map(),
        dealEpoch: existing ? existing.dealEpoch : 0,
        playedCardsHistory: existing ? existing.playedCardsHistory : [],
      };

      this.syncPublicPlayers(session);
      activeRooms.set(dbRoom.id, session);
      activeRooms.set('room_' + dbRoom.code.toLowerCase(), session);

      return session;
    } catch (err) {
      console.warn('Error loading session from DB:', err);
      return null;
    }
  }

  static getOrCreateSession(roomId: string, roomCode?: string, maxPlayers?: number): RoomSession {
    let session = activeRooms.get(roomId);
    if (!session) {
      session = {
        state: {
          roomId,
          roomCode: roomCode || roomId.replace('room_', '').toUpperCase(),
          status: 'waiting',
          roundNumber: 1,
          maxRounds: 5,
          maxPlayers: maxPlayers && maxPlayers >= 2 && maxPlayers <= 8 ? maxPlayers : 4,
          currentTurnPlayerId: null,
          leadPlayerId: null,
          suitLed: null,
          currentTrick: [],
          discardPileCount: 0,
          players: [],
          bhabhiPlayerId: null,
          lastRoundBhabhiId: null,
          rematchReadyPlayerIds: [],
          logs: [
            {
              id: 'log-' + Date.now(),
              timestamp: Date.now(),
              text: 'Royal table opened. Waiting for players to take seats.',
              type: 'info',
            },
          ],
          chatMessages: [
            {
              id: 'chat-init-1',
              playerId: 'system',
              playerName: 'Dealer',
              playerAvatar: AVATAR_PRESETS[2],
              text: 'Welcome to the table. Add players or bots and deal when ready.',
              timestamp: formatTime(),
            },
          ],
          isFirstTrickOfGame: true,
          lastThola: null,
          deckType: 'single',
          botSpeed: 'normal',
          botDifficulty: 'pro',
          turnSecondsLimit: 15,
          isDealing: false,
          safePlayersOrder: [],
          brokenSuits: [],
        },
        playersPrivate: new Map(),
        clients: new Map(),
        sseClients: new Map(),
        dealEpoch: 0,
        playedCardsHistory: [],
      };
      activeRooms.set(roomId, session);
    }
    return session;
  }

  private static isHostPlayer(session: RoomSession, playerId?: string): boolean {
    if (!playerId) return false;
    const player = session.playersPrivate.get(playerId);
    return Boolean(player?.isHost);
  }

  static joinOrReconnectPlayer(
    roomId: string,
    playerId: string,
    playerName: string,
    avatarUrl?: string
  ): { success: boolean; state: GameState; error?: string } {
    const session = this.getOrCreateSession(roomId);
    const existing = session.playersPrivate.get(playerId);

    if (!existing) {
      if (session.state.status === 'in_progress') {
        return {
          success: false,
          state: session.state,
          error: 'Match is already in progress at this table.',
        };
      }
      if (session.playersPrivate.size >= session.state.maxPlayers) {
        return {
          success: false,
          state: session.state,
          error: `Table is full (${session.state.maxPlayers}/${session.state.maxPlayers} seats occupied).`,
        };
      }
    }

    const state = this.registerPlayer(roomId, playerId, playerName, avatarUrl);
    return { success: true, state };
  }

  static registerPlayer(
    roomId: string,
    playerId: string,
    playerName: string,
    avatarUrl?: string
  ): GameState {
    const session = this.getOrCreateSession(roomId);

    let player = session.playersPrivate.get(playerId);
    if (!player) {
      const seat = session.playersPrivate.size;
      const isHost = seat === 0 || !Array.from(session.playersPrivate.values()).some((p) => p.isHost);
      const chosenAvatar = avatarUrl || AVATAR_PRESETS[seat % AVATAR_PRESETS.length];

      player = {
        id: playerId,
        name: playerName,
        avatarUrl: chosenAvatar,
        seat,
        isHost,
        isConnected: true,
        cardCount: 0,
        cards: [],
        isSafe: false,
        isBhabhi: false,
      };
      session.playersPrivate.set(playerId, player);

      session.state.logs.push({
        id: 'log-' + Date.now() + Math.random(),
        timestamp: Date.now(),
        text: `${playerName} took seat #${seat + 1}.`,
        type: 'info',
      });
    } else {
      player.isConnected = true;
      if (playerName) player.name = playerName;
      if (avatarUrl) {
        player.avatarUrl = avatarUrl;
      }
    }

    this.syncPublicPlayers(session);
    this.persistToDb(session).catch(() => {});
    this.broadcastState(session);

    return this.getPlayerState(session, playerId);
  }

  static async leaveRoom(roomId: string, playerId: string): Promise<GameState | null> {
    const session = await this.ensureSession(roomId);
    session.clients.delete(playerId);
    session.sseClients.delete(playerId);

    const player = session.playersPrivate.get(playerId);
    if (!player) {
      return session.state;
    }

    if (session.state.status === 'waiting') {
      const wasHost = player.isHost;
      const leavingName = player.name;
      session.playersPrivate.delete(playerId);

      // Re-index seats cleanly
      const remaining = Array.from(session.playersPrivate.values()).sort((a, b) => a.seat - b.seat);
      remaining.forEach((p, idx) => {
        p.seat = idx;
      });

      if (wasHost && remaining.length > 0) {
        const nextHuman = remaining.find((p) => !p.id.startsWith('bot_')) || remaining[0];
        nextHuman.isHost = true;
      }

      session.state.logs.push({
        id: 'log-' + Date.now(),
        timestamp: Date.now(),
        text: `${leavingName} left the table.`,
        type: 'info',
      });
    } else {
      player.isConnected = false;
    }

    this.syncPublicPlayers(session);
    await this.persistToDb(session);
    this.broadcastState(session);
    return session.state;
  }

  static updatePlayerProfile(
    roomId: string,
    playerId: string,
    playerName: string,
    avatarUrl?: string
  ): GameState {
    const session = this.getOrCreateSession(roomId);
    const player = session.playersPrivate.get(playerId);
    if (player) {
      player.name = playerName;
      if (avatarUrl) player.avatarUrl = avatarUrl;
      this.syncPublicPlayers(session);
      this.persistToDb(session).catch(() => {});
      this.broadcastState(session);
    }
    return this.getPlayerState(session, playerId);
  }

  static async setMaxPlayers(
    roomId: string,
    initiatingPlayerId: string,
    maxPlayers: number
  ): Promise<{ success: boolean; state: GameState; error?: string }> {
    const session = await this.ensureSession(roomId);
    if (!this.isHostPlayer(session, initiatingPlayerId)) {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: 'Only the table host can change seat capacity.',
      };
    }
    if (session.state.status !== 'waiting') {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: 'Seat capacity can only be changed while waiting for players.',
      };
    }
    if (maxPlayers < 2 || maxPlayers > 8) {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: 'Table capacity must be between 2 and 8 players.',
      };
    }
    if (maxPlayers < session.playersPrivate.size) {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: `Cannot reduce capacity below current seated players (${session.playersPrivate.size}).`,
      };
    }

    session.state.maxPlayers = maxPlayers;
    session.state.logs.push({
      id: 'log-' + Date.now(),
      timestamp: Date.now(),
      text: `Table capacity updated to ${maxPlayers} players.`,
      type: 'info',
    });
    this.syncPublicPlayers(session);
    await this.persistToDb(session);
    this.broadcastState(session);
    return { success: true, state: this.getPlayerState(session, initiatingPlayerId) };
  }

  static registerClient(
    roomId: string,
    playerId: string,
    playerName: string,
    ws: WebSocket,
    avatarUrl?: string
  ) {
    const session = this.getOrCreateSession(roomId);
    session.clients.set(playerId, ws);
    this.registerPlayer(roomId, playerId, playerName, avatarUrl);
  }

  static unregisterClient(roomId: string, playerId: string) {
    const session = activeRooms.get(roomId);
    if (!session) return;

    session.clients.delete(playerId);
    if (!session.sseClients.has(playerId)) {
      const player = session.playersPrivate.get(playerId);
      if (player) {
        player.isConnected = false;
      }
      this.syncPublicPlayers(session);
      this.broadcastState(session);
    }
  }

  static async registerSseClient(
    roomId: string,
    playerId: string,
    sendCallback: (msg: ServerMessage) => void
  ) {
    const session = await this.ensureSession(roomId);
    session.sseClients.set(playerId, sendCallback);

    const player = session.playersPrivate.get(playerId);
    if (player && !player.isConnected) {
      player.isConnected = true;
      this.syncPublicPlayers(session);
      this.broadcastState(session);
    }

    const playerState = this.getPlayerState(session, playerId);
    sendCallback({
      type: 'STATE_UPDATE',
      state: playerState,
      tholaInfo: session.state.lastThola || undefined,
    });
  }

  static unregisterSseClient(roomId: string, playerId: string) {
    const session = activeRooms.get(roomId);
    if (!session) return;
    session.sseClients.delete(playerId);

    if (!session.clients.has(playerId)) {
      const player = session.playersPrivate.get(playerId);
      if (player) {
        player.isConnected = false;
        this.syncPublicPlayers(session);
        this.broadcastState(session);
      }
    }
  }

  static getPlayerState(session: RoomSession, playerId: string): GameState {
    const playerPrivate = session.playersPrivate.get(playerId);
    return {
      ...session.state,
      myCards: playerPrivate ? playerPrivate.cards : [],
    };
  }

  static async addBotPlayer(
    roomId: string,
    initiatingPlayerId?: string
  ): Promise<{ success: boolean; state: GameState; error?: string }> {
    const session = await this.ensureSession(roomId);

    if (!this.isHostPlayer(session, initiatingPlayerId)) {
      return {
        success: false,
        state: session.state,
        error: 'Only the table host can add bots.',
      };
    }

    if (session.state.status !== 'waiting') {
      return {
        success: false,
        state: session.state,
        error: 'Bots can only be added before the match starts.',
      };
    }

    if (session.playersPrivate.size >= session.state.maxPlayers) {
      return { success: false, state: session.state, error: 'Table is full' };
    }

    const botIndex = session.playersPrivate.size;
    const botId = `bot_${botIndex}_${Math.random().toString(36).substring(7)}`;
    const botName = BOT_NAMES[(botIndex - 1) % BOT_NAMES.length] || `Bot ${botIndex + 1}`;
    const botAvatar =
      BOT_AVATARS[(botIndex - 1) % BOT_AVATARS.length] ||
      AVATAR_PRESETS[botIndex % AVATAR_PRESETS.length];

    this.registerPlayer(roomId, botId, botName, botAvatar);
    return { success: true, state: session.state };
  }

  static sendChatMessage(
    roomId: string,
    playerId: string,
    text: string,
    isReaction = false
  ): ChatMessage | null {
    const session = activeRooms.get(roomId);
    if (!session) return null;

    const cleanText = String(text).trim().slice(0, 120);
    if (!cleanText) return null;

    const sender = session.playersPrivate.get(playerId);
    const isSystem = playerId === 'dealer' || playerId === 'system';
    const chatMsg: ChatMessage = {
      id: 'chat-' + Date.now() + Math.random().toString(36).substring(7),
      playerId,
      playerName: isSystem ? 'Dealer' : sender ? sender.name : 'Spectator',
      playerAvatar: isSystem ? AVATAR_PRESETS[2] : sender ? sender.avatarUrl : AVATAR_PRESETS[0],
      text: cleanText,
      timestamp: formatTime(),
      isReaction,
    };

    session.state.chatMessages.push(chatMsg);
    if (session.state.chatMessages.length > 40) {
      session.state.chatMessages = session.state.chatMessages.slice(-40);
    }

    this.broadcastState(session);
    return chatMsg;
  }

  static async setDeckType(
    roomId: string,
    initiatingPlayerId: string,
    deckType: 'single' | 'double'
  ): Promise<{ success: boolean; state: GameState; error?: string }> {
    const session = await this.ensureSession(roomId);

    if (!this.isHostPlayer(session, initiatingPlayerId)) {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: 'Only the table host can change deck configuration.',
      };
    }

    if (session.state.status === 'in_progress') {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: 'Cannot change deck size during an active round.',
      };
    }

    session.state.deckType = deckType === 'double' ? 'double' : 'single';
    const desc = session.state.deckType === 'double' ? 'Double Deck (104 Cards)' : 'Single Deck (52 Cards)';
    session.state.logs.push({
      id: 'log-' + Date.now(),
      timestamp: Date.now(),
      text: `Deck mode updated to: ${desc}`,
      type: 'info',
    });

    this.syncPublicPlayers(session);
    await this.persistToDb(session);
    this.broadcastState(session);
    return { success: true, state: this.getPlayerState(session, initiatingPlayerId) };
  }

  static async setTableOptions(
    roomId: string,
    initiatingPlayerId: string,
    options: {
      botSpeed?: BotSpeed;
      botDifficulty?: BotDifficulty;
      turnSecondsLimit?: number;
    }
  ): Promise<{ success: boolean; state: GameState; error?: string }> {
    const session = await this.ensureSession(roomId);
    if (!this.isHostPlayer(session, initiatingPlayerId)) {
      return {
        success: false,
        state: this.getPlayerState(session, initiatingPlayerId),
        error: 'Only the table host can adjust table pacing and bot settings.',
      };
    }

    if (options.botSpeed && ['fast', 'normal', 'relaxed'].includes(options.botSpeed)) {
      session.state.botSpeed = options.botSpeed;
    }
    if (options.botDifficulty && ['novice', 'pro', 'shark'].includes(options.botDifficulty)) {
      session.state.botDifficulty = options.botDifficulty;
    }
    if (
      typeof options.turnSecondsLimit === 'number' &&
      [0, 15, 30].includes(options.turnSecondsLimit)
    ) {
      session.state.turnSecondsLimit = options.turnSecondsLimit;
    }

    this.syncPublicPlayers(session);
    await this.persistToDb(session);
    this.broadcastState(session);
    return { success: true, state: this.getPlayerState(session, initiatingPlayerId) };
  }

  static async toggleRematchReady(
    roomId: string,
    playerId: string
  ): Promise<{ success: boolean; state: GameState; error?: string }> {
    const session = await this.ensureSession(roomId);
    const player = session.playersPrivate.get(playerId);
    if (!player) {
      return {
        success: false,
        state: this.getPlayerState(session, playerId),
        error: 'Only seated players can signal rematch readiness.',
      };
    }
    const list = session.state.rematchReadyPlayerIds || [];
    if (list.includes(playerId)) {
      session.state.rematchReadyPlayerIds = list.filter((id) => id !== playerId);
    } else {
      session.state.rematchReadyPlayerIds = [...list, playerId];
    }
    this.syncPublicPlayers(session);
    this.broadcastState(session);
    return { success: true, state: this.getPlayerState(session, playerId) };
  }

  static async startNextRound(
    roomId: string,
    initiatingPlayerId: string
  ): Promise<{ success: boolean; error?: string }> {
    const session = await this.ensureSession(roomId);
    if (!this.isHostPlayer(session, initiatingPlayerId)) {
      return { success: false, error: 'Only the table host can start the next round.' };
    }
    if (session.state.status !== 'game_over') {
      return { success: false, error: 'Current round is not finished yet.' };
    }

    session.state.roundNumber = (session.state.roundNumber || 1) + 1;
    session.state.maxRounds = Math.max(session.state.maxRounds || 5, session.state.roundNumber);
    return this.startGame(roomId, initiatingPlayerId);
  }

  static async startGame(
    roomId: string,
    initiatingPlayerId: string
  ): Promise<{ success: boolean; error?: string }> {
    const session = await this.ensureSession(roomId);

    if (!this.isHostPlayer(session, initiatingPlayerId)) {
      return { success: false, error: 'Only the table host can deal cards.' };
    }

    if (session.state.status === 'in_progress') {
      return { success: false, error: 'Match is already in progress.' };
    }

    const playerList = Array.from(session.playersPrivate.values()).sort((a, b) => a.seat - b.seat);
    if (playerList.length < 2) {
      return { success: false, error: 'At least 2 players are required to start.' };
    }

    session.dealEpoch += 1;
    session.playedCardsHistory = [];
    const epoch = session.dealEpoch;

    const deckType = session.state.deckType || 'single';
    const hands = dealCards(playerList.length, deckType);
    playerList.forEach((p, idx) => {
      p.cards = hands[idx];
      p.cardCount = p.cards.length;
      p.isSafe = false;
      p.isBhabhi = false;
    });

    const startingPlayerId = findAceOfSpadesHolder(playerList) || playerList[0].id;
    const starterName = session.playersPrivate.get(startingPlayerId)?.name || 'Player';

    session.state.status = 'in_progress';
    session.state.currentTurnPlayerId = startingPlayerId;
    session.state.leadPlayerId = startingPlayerId;
    session.state.suitLed = null;
    session.state.currentTrick = [];
    session.state.discardPileCount = 0;
    session.state.bhabhiPlayerId = null;
    session.state.rematchReadyPlayerIds = [];
    session.state.isFirstTrickOfGame = true;
    session.state.lastThola = null;
    session.state.safePlayersOrder = [];
    session.state.brokenSuits = [];
    session.state.trickResolving = false;
    session.state.trickResultBanner = null;
    session.state.consecutiveTholaPlayerId = null;
    session.state.consecutiveTholaCount = 0;
    session.state.isDealing = true;

    session.state.logs.push({
      id: 'log-' + Date.now(),
      timestamp: Date.now(),
      text: `Round ${session.state.roundNumber} started (${deckType === 'double' ? '104 cards' : '52 cards'}). ${starterName} holds the Ace of Spades (A♠) and leads.`,
      type: 'win',
    });

    this.syncPublicPlayers(session);
    await this.persistToDb(session);
    this.broadcastState(session);

    setTimeout(() => {
      if (session.dealEpoch !== epoch || session.state.status !== 'in_progress') return;
      session.state.isDealing = false;
      RoomManager.syncPublicPlayers(session);
      RoomManager.persistToDb(session).catch(() => {});
      RoomManager.broadcastState(session);
      RoomManager.checkAndTriggerBotTurn(session, epoch);
    }, 2400);

    return { success: true };
  }

  static async playCard(
    roomId: string,
    playerId: string,
    cardId: string
  ): Promise<{ success: boolean; error?: string }> {
    const session = await this.ensureSession(roomId);
    if (!session) return { success: false, error: 'Room not found' };

    if (session.state.status !== 'in_progress') {
      return { success: false, error: 'Game is not in progress' };
    }

    if (session.state.isDealing) {
      return { success: false, error: 'Cards are currently being dealt, please wait.' };
    }

    if (session.state.trickResolving) {
      return { success: false, error: 'Trick is currently resolving, please wait.' };
    }

    if (session.state.currentTurnPlayerId !== playerId) {
      return { success: false, error: 'It is not your turn' };
    }

    const player = session.playersPrivate.get(playerId);
    if (!player) return { success: false, error: 'Player not found' };

    const cardIndex = player.cards.findIndex((c) => c.id === cardId);
    if (cardIndex === -1) return { success: false, error: 'Card not in hand' };

    const card = player.cards[cardIndex];

    const check = canPlayCard(
      card,
      player.cards,
      session.state.suitLed,
      session.state.isFirstTrickOfGame
    );

    if (!check.allowed) {
      return { success: false, error: check.reason || 'Invalid card play' };
    }

    player.cards.splice(cardIndex, 1);
    player.cardCount = player.cards.length;
    session.playedCardsHistory.push(card);

    if (!session.state.suitLed) {
      session.state.suitLed = card.suit;
      session.state.leadPlayerId = playerId;
    }

    const playedCard: PlayedCard = {
      card,
      playerId,
      playerName: player.name,
      playerAvatar: player.avatarUrl,
      seat: player.seat,
    };
    session.state.currentTrick.push(playedCard);

    session.state.logs.push({
      id: 'log-' + Date.now() + Math.random(),
      timestamp: Date.now(),
      text: `${player.name} played ${card.rank}${SUIT_SYMBOLS[card.suit]}`,
      type: 'play',
    });

    const eligibleToPlayThisTrick = Array.from(session.playersPrivate.values()).filter(
      (p) => (!p.isSafe && p.cards.length > 0) || session.state.currentTrick.some((tc) => tc.playerId === p.id)
    );

    const hasTholaOccurred =
      !session.state.isFirstTrickOfGame &&
      session.state.suitLed &&
      card.suit !== session.state.suitLed;
    const allPlayed = session.state.currentTrick.length >= eligibleToPlayThisTrick.length;

    if (hasTholaOccurred || allPlayed) {
      this.resolveCurrentTrickWithPause(session, session.dealEpoch);
    } else {
      const nextCandidates = Array.from(session.playersPrivate.values()).filter(
        (p) => !p.isSafe && p.cards.length > 0 && !session.state.currentTrick.some((tc) => tc.playerId === p.id)
      );

      let nextId: string | null = null;
      if (nextCandidates.length > 0) {
        const allList = Array.from(session.playersPrivate.values()).sort((a, b) => a.seat - b.seat);
        const currentSeat = player.seat;
        const nextAfter = allList.find(
          (p) => p.seat > currentSeat && nextCandidates.some((nc) => nc.id === p.id)
        );
        const nextWrapped = allList.find((p) => nextCandidates.some((nc) => nc.id === p.id));
        nextId = (nextAfter || nextWrapped)?.id || null;
      }

      if (!nextId) {
        this.resolveCurrentTrickWithPause(session, session.dealEpoch);
        return { success: true };
      }

      session.state.currentTurnPlayerId = nextId;
      this.syncPublicPlayers(session);
      await this.persistToDb(session);
      this.broadcastState(session);
      this.checkAndTriggerBotTurn(session, session.dealEpoch);
    }

    return { success: true };
  }

  private static checkAndTriggerBotTurn(session: RoomSession, epoch: number) {
    if (
      session.dealEpoch !== epoch ||
      session.state.isDealing ||
      session.state.trickResolving ||
      session.state.status !== 'in_progress'
    ) {
      return;
    }

    const nextTurnId = session.state.currentTurnPlayerId;
    if (!nextTurnId || !nextTurnId.startsWith('bot_')) return;

    const bot = session.playersPrivate.get(nextTurnId);
    if (!bot || bot.cards.length === 0 || bot.isSafe) return;

    const botSpeedDelay =
      session.state.botSpeed === 'fast'
        ? 450
        : session.state.botSpeed === 'relaxed'
        ? 1850
        : 1050;

    setTimeout(() => {
      if (
        session.dealEpoch !== epoch ||
        session.state.isDealing ||
        session.state.trickResolving ||
        session.state.status !== 'in_progress' ||
        session.state.currentTurnPlayerId !== nextTurnId
      ) {
        return;
      }

      const eligibleCount = Array.from(session.playersPrivate.values()).filter(
        (p) => (!p.isSafe && p.cards.length > 0) || session.state.currentTrick.some((tc) => tc.playerId === p.id)
      ).length;

      const cardToPlay = getSmartBotMove(
        bot.cards,
        session.state.currentTrick,
        session.state.suitLed,
        session.state.isFirstTrickOfGame,
        eligibleCount,
        session.state.brokenSuits || [],
        session.state.botDifficulty || 'pro',
        session.playedCardsHistory
      );

      const isTholaThrow =
        !session.state.isFirstTrickOfGame &&
        session.state.suitLed &&
        cardToPlay.suit !== session.state.suitLed;
      if (isTholaThrow) {
        const reactions = ['Thola!', 'Take that!', 'Picking up?', 'Clean drop!'];
        const chosen = reactions[Math.floor(Math.random() * reactions.length)];
        setTimeout(() => {
          if (session.dealEpoch !== epoch) return;
          RoomManager.sendChatMessage(session.state.roomId, nextTurnId, chosen);
        }, 200);
      }

      RoomManager.playCard(session.state.roomId, nextTurnId, cardToPlay.id);
    }, botSpeedDelay);
  }

  private static resolveCurrentTrickWithPause(session: RoomSession, epoch: number) {
    if (!session.state.suitLed || session.state.currentTrick.length === 0) return;

    const result = evaluateTrick(
      session.state.currentTrick,
      session.state.suitLed,
      Boolean(session.state.isFirstTrickOfGame)
    );

    session.state.trickResolving = true;
    session.state.currentTurnPlayerId = null;

    if (result.type === 'thola' && result.penalizedPlayerId && result.cardsAdded) {
      if (!session.state.brokenSuits) session.state.brokenSuits = [];
      if (session.state.suitLed && !session.state.brokenSuits.includes(session.state.suitLed)) {
        session.state.brokenSuits.push(session.state.suitLed);
      }

      if (session.state.consecutiveTholaPlayerId === result.penalizedPlayerId) {
        session.state.consecutiveTholaCount = (session.state.consecutiveTholaCount || 1) + 1;
      } else {
        session.state.consecutiveTholaPlayerId = result.penalizedPlayerId;
        session.state.consecutiveTholaCount = 1;
      }

      const penalizedPlayer = session.playersPrivate.get(result.penalizedPlayerId);
      const penalizedName = penalizedPlayer ? penalizedPlayer.name : 'Player';

      const highestLedPlay = session.state.currentTrick
        .filter((tc) => tc.card.suit === session.state.suitLed)
        .sort((a, b) => b.card.value - a.card.value)[0];

      session.state.lastThola = {
        penalizedPlayerName: penalizedName,
        cardsCount: result.cardsAdded.length,
      };

      session.state.trickResultBanner = {
        text: `THOLA! ${penalizedName} picked up ${result.cardsAdded.length} cards`,
        type: 'thola',
        winnerId: result.penalizedPlayerId,
        winnerName: penalizedName,
        winningCardId: highestLedPlay?.card.id,
      };

      session.state.logs.push({
        id: 'log-' + Date.now() + Math.random(),
        timestamp: Date.now(),
        text: `THOLA: ${penalizedName} held highest ${session.state.suitLed} and collected ${result.cardsAdded.length} cards.`,
        type: 'thola',
      });
    } else {
      session.state.consecutiveTholaPlayerId = null;
      session.state.consecutiveTholaCount = 0;

      const winningPlay = session.state.currentTrick
        .filter((tc) => tc.card.suit === session.state.suitLed)
        .sort((a, b) => b.card.value - a.card.value)[0];

      session.state.lastThola = null;
      session.state.trickResultBanner = {
        text: `${result.winnerPlayerName} won the trick`,
        type: 'win',
        winnerId: result.winnerPlayerId,
        winnerName: result.winnerPlayerName,
        winningCardId: winningPlay?.card.id,
      };

      session.state.logs.push({
        id: 'log-' + Date.now() + Math.random(),
        timestamp: Date.now(),
        text: `${result.winnerPlayerName} won the trick.`,
        type: 'win',
      });
    }

    this.syncPublicPlayers(session);
    this.broadcastState(session);

    setTimeout(async () => {
      if (!activeRooms.has(session.state.roomId) || session.dealEpoch !== epoch) return;

      if (result.type === 'thola' && result.penalizedPlayerId && result.cardsAdded) {
        const penalizedPlayer = session.playersPrivate.get(result.penalizedPlayerId);
        if (penalizedPlayer) {
          penalizedPlayer.cards = sortHand([...penalizedPlayer.cards, ...result.cardsAdded]);
          penalizedPlayer.cardCount = penalizedPlayer.cards.length;
          penalizedPlayer.isSafe = false;
        }
      } else {
        session.state.discardPileCount += session.state.currentTrick.length;
      }

      // Power Card Rule: Winning trick on final card -> draw 1 card from next active player clockwise
      if (result.type === 'win' && result.winnerPlayerId) {
        const winner = session.playersPrivate.get(result.winnerPlayerId);
        if (winner && winner.cards.length === 0) {
          const donorId = getNextClockwiseLead(
            Array.from(session.playersPrivate.values()),
            winner.seat
          );
          const donor = donorId ? session.playersPrivate.get(donorId) : null;
          if (donor && donor.cards.length > 0) {
            const randIdx = Math.floor(Math.random() * donor.cards.length);
            const drawnCard = donor.cards.splice(randIdx, 1)[0];
            donor.cardCount = donor.cards.length;

            winner.cards = [drawnCard];
            winner.cardCount = 1;
            winner.isSafe = false;

            session.state.logs.push({
              id: 'log-' + Date.now() + Math.random(),
              timestamp: Date.now(),
              text: `POWER CARD RULE: ${winner.name} won on their final card and drew 1 card from ${donor.name}.`,
              type: 'play',
            });
            RoomManager.sendChatMessage(
              session.state.roomId,
              'dealer',
              `${winner.name} won on their final card (Power Card Rule) and drew 1 card from ${donor.name}.`
            );
          }
        }
      }

      // Check Safe status
      session.playersPrivate.forEach((p) => {
        if (p.cards.length === 0 && !p.isSafe) {
          p.isSafe = true;
          if (!session.state.safePlayersOrder) session.state.safePlayersOrder = [];
          if (!session.state.safePlayersOrder.includes(p.id)) {
            session.state.safePlayersOrder.push(p.id);
          }
          session.state.logs.push({
            id: 'log-' + Date.now() + Math.random(),
            timestamp: Date.now(),
            text: `${p.name} cleared all cards and is SAFE.`,
            type: 'safe',
          });
          if (p.id.startsWith('bot_')) {
            RoomManager.sendChatMessage(session.state.roomId, p.id, 'Safe!');
          }
        }
      });

      session.state.currentTrick = [];
      session.state.suitLed = null;
      session.state.isFirstTrickOfGame = false;
      session.state.trickResolving = false;
      session.state.trickResultBanner = null;

      const remainingUnsafe = Array.from(session.playersPrivate.values()).filter(
        (p) => !p.isSafe && p.cards.length > 0
      );

      if (remainingUnsafe.length <= 1) {
        if (remainingUnsafe.length === 1) {
          RoomManager.declareBhabhi(session, remainingUnsafe[0]);
        }
        session.state.currentTurnPlayerId = null;
        session.state.leadPlayerId = null;
      } else {
        let nextLeadId: string | null = null;

        if (result.type === 'thola' && result.penalizedPlayerId) {
          const penalizedPlayer = session.playersPrivate.get(result.penalizedPlayerId);
          const consecutiveCount = session.state.consecutiveTholaCount || 1;

          if (consecutiveCount >= 2 && penalizedPlayer) {
            const nextPersonId = getNextClockwiseLead(
              Array.from(session.playersPrivate.values()),
              penalizedPlayer.seat
            );
            const nextPerson = nextPersonId ? session.playersPrivate.get(nextPersonId) : null;

            if (nextPerson && nextPerson.cards.length > 1) {
              const randIdx = Math.floor(Math.random() * nextPerson.cards.length);
              const reliefCard = nextPerson.cards.splice(randIdx, 1)[0];
              nextPerson.cardCount = nextPerson.cards.length;
              penalizedPlayer.cards = sortHand([...penalizedPlayer.cards, reliefCard]);
              penalizedPlayer.cardCount = penalizedPlayer.cards.length;

              session.state.logs.push({
                id: 'log-' + Date.now() + Math.random(),
                timestamp: Date.now(),
                text: `THOLA RELIEF: ${penalizedPlayer.name} took ${consecutiveCount} Tholas in a row and drew 1 relief card from ${nextPerson.name}.`,
                type: 'thola',
              });
            }

            const tholaGiver = result.tholaGiverPlayerId
              ? session.playersPrivate.get(result.tholaGiverPlayerId)
              : null;
            if (tholaGiver && !tholaGiver.isSafe && tholaGiver.cards.length > 0) {
              nextLeadId = tholaGiver.id;
            } else if (nextPersonId) {
              nextLeadId = nextPersonId;
            } else {
              nextLeadId = result.penalizedPlayerId;
            }

            session.state.consecutiveTholaPlayerId = null;
            session.state.consecutiveTholaCount = 0;

            RoomManager.sendChatMessage(
              session.state.roomId,
              'dealer',
              `Consecutive Thola relief: lead passes to ${session.playersPrivate.get(nextLeadId)?.name}.`
            );
          } else {
            nextLeadId = result.penalizedPlayerId;
          }
        } else {
          const winnerCandidate = session.playersPrivate.get(result.nextLeadPlayerId);
          if (winnerCandidate && !winnerCandidate.isSafe && winnerCandidate.cards.length > 0) {
            nextLeadId = winnerCandidate.id;
          } else {
            const winnerSeat = winnerCandidate ? winnerCandidate.seat : 0;
            nextLeadId = getNextClockwiseLead(
              Array.from(session.playersPrivate.values()),
              winnerSeat
            );
          }
        }

        session.state.currentTurnPlayerId = nextLeadId;
        session.state.leadPlayerId = nextLeadId;
      }

      RoomManager.syncPublicPlayers(session);
      await RoomManager.persistToDb(session);
      RoomManager.broadcastState(session);

      if (session.state.status === 'in_progress') {
        RoomManager.checkAndTriggerBotTurn(session, epoch);
      }
    }, 1800);
  }

  private static declareBhabhi(session: RoomSession, bhabhiPlayer: PlayerPrivate) {
    bhabhiPlayer.isBhabhi = true;
    session.state.status = 'game_over';
    session.state.bhabhiPlayerId = bhabhiPlayer.id;
    session.state.lastRoundBhabhiId = bhabhiPlayer.id;
    session.state.currentTurnPlayerId = null;

    session.state.logs.push({
      id: 'log-' + Date.now(),
      timestamp: Date.now(),
      text: `GAME OVER: ${bhabhiPlayer.name} is the BHABHI!`,
      type: 'game_over',
    });
  }

  static async resetGame(
    roomId: string,
    initiatingPlayerId?: string
  ): Promise<{ success: boolean; error?: string }> {
    const session = await this.ensureSession(roomId);

    if (initiatingPlayerId && !this.isHostPlayer(session, initiatingPlayerId)) {
      return { success: false, error: 'Only the table host can reset the table.' };
    }

    session.dealEpoch += 1;
    session.playedCardsHistory = [];
    session.playersPrivate.forEach((p) => {
      p.cards = [];
      p.cardCount = 0;
      p.isSafe = false;
      p.isBhabhi = false;
    });

    session.state.status = 'waiting';
    session.state.currentTurnPlayerId = null;
    session.state.leadPlayerId = null;
    session.state.suitLed = null;
    session.state.currentTrick = [];
    session.state.discardPileCount = 0;
    session.state.bhabhiPlayerId = null;
    session.state.rematchReadyPlayerIds = [];
    session.state.isFirstTrickOfGame = true;
    session.state.lastThola = null;
    session.state.isDealing = false;
    session.state.trickResolving = false;
    session.state.trickResultBanner = null;
    session.state.consecutiveTholaPlayerId = null;
    session.state.consecutiveTholaCount = 0;

    session.state.logs.push({
      id: 'log-' + Date.now(),
      timestamp: Date.now(),
      text: 'Table reset. Ready to deal a new round.',
      type: 'info',
    });

    this.syncPublicPlayers(session);
    await this.persistToDb(session);
    this.broadcastState(session);
    return { success: true };
  }

  private static syncPublicPlayers(session: RoomSession) {
    session.state.players = Array.from(session.playersPrivate.values())
      .sort((a, b) => a.seat - b.seat)
      .map((p) => ({
        id: p.id,
        name: p.name,
        avatarUrl: p.avatarUrl,
        seat: p.seat,
        isHost: p.isHost,
        isConnected: p.isConnected,
        cardCount: p.cardCount,
        isSafe: p.isSafe,
        isBhabhi: p.isBhabhi,
      }));
  }

  static broadcastState(session: RoomSession) {
    session.clients.forEach((ws, playerId) => {
      if (ws.readyState === 1) {
        const playerState = this.getPlayerState(session, playerId);
        const msg: ServerMessage = {
          type: 'STATE_UPDATE',
          state: playerState,
          tholaInfo: session.state.lastThola || undefined,
        };
        try {
          ws.send(JSON.stringify(msg));
        } catch (err) {
          console.error('Failed to send WS message:', err);
        }
      }
    });

    session.sseClients.forEach((sendCallback, playerId) => {
      const playerState = this.getPlayerState(session, playerId);
      const msg: ServerMessage = {
        type: 'STATE_UPDATE',
        state: playerState,
        tholaInfo: session.state.lastThola || undefined,
      };
      try {
        sendCallback(msg);
      } catch (err) {
        console.error('Failed to send SSE message:', err);
      }
    });
  }

  static async persistToDb(session: RoomSession) {
    if (!db) return;
    try {
      const playersData = Array.from(session.playersPrivate.entries());
      await db
        .insert(rooms)
        .values({
          id: session.state.roomId,
          code: session.state.roomCode,
          status: session.state.status,
          currentTurnPlayerId: session.state.currentTurnPlayerId,
          leadPlayerId: session.state.leadPlayerId,
          suitLed: session.state.suitLed,
          currentTrick: session.state.currentTrick,
          discardPile: [],
          bhabhiPlayerId: session.state.bhabhiPlayerId,
          maxPlayers: session.state.maxPlayers,
          isFirstTrick: session.state.isFirstTrickOfGame,
          logs: session.state.logs.slice(-30),
          stateJson: session.state,
          playersData,
          updatedAt: new Date(),
        })
        .onConflictDoUpdate({
          target: rooms.id,
          set: {
            status: session.state.status,
            currentTurnPlayerId: session.state.currentTurnPlayerId,
            leadPlayerId: session.state.leadPlayerId,
            suitLed: session.state.suitLed,
            currentTrick: session.state.currentTrick,
            bhabhiPlayerId: session.state.bhabhiPlayerId,
            maxPlayers: session.state.maxPlayers,
            isFirstTrick: session.state.isFirstTrickOfGame,
            logs: session.state.logs.slice(-30),
            stateJson: session.state,
            playersData,
            updatedAt: new Date(),
          },
        });
    } catch (e) {
      console.warn('DB sync warning:', e);
    }
  }
}
