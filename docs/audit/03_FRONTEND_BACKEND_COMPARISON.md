# Frontend vs. Backend Architecture Comparison Audit

**Scope:** Side-by-side verification of Client Components (`Lobby`, `GameTable`, `StartFlow`, `ProfileModal`, `Admin`) against Backend API Routes (`/api/rooms`, `/api/rooms/action`, `/api/rooms/stream`, `/api/ws`, `/api/auth`, `/api/admin/settings`) and `RoomManager`.

---

## 1. Transport & Room API Comparison

| Feature / Flow | Frontend Behavior | Backend Behavior | Discrepancy / Bug Found |
|---|---|---|---|
| **Initial Room Join (`GameTable.tsx:325`)** | `GET /api/rooms?roomId=...&playerId=...&playerName=...` | `RoomManager.registerPlayer(roomId, playerId, playerName, avatarUrl)` | **Missing `avatarUrl`:** `GameTable.loadInitialState()` omits `avatarUrl` in query string, whereas `Lobby.handleJoinByCode()` includes it. Also `api/ws/route.ts` line 107 omits `avatarUrl` when falling back. |
| **WebSocket vs SSE (`GameTable.tsx:375`)** | Tries `wss://.../api/ws`, falls back to `/api/rooms/stream` SSE + 1.5s polling | `@vercel/functions` `upgradeWebSocket` throws in Node/Next runtime -> returns JSON `{ status: 'fallback' }`, then SSE streams updates | Works in fallback mode, **but** SSE registration in `api/rooms/stream/route.ts` does not call `ensureSession(roomId)` first (calls sync `getOrCreateSession`), risking an empty shell if DB wasn't hydrated yet. Also `ws.on('close')` marks `isConnected = false`, whereas `unregisterSseClient` does NOT. |
| **Leaving a Room (`GameTable.tsx:851`)** | `onLeave()` merely sets `inRoom = false` in React state | No `LEAVE_ROOM` action exists in `/api/rooms/action` or `RoomManager` | **Bug:** Leaving a waiting room leaves the player phantom-seated indefinitely, holding seat slots and host status. Needs `LEAVE_ROOM` endpoint + host reassignment. |
| **Profile Updates (`GameTable.tsx:1617`)** | `dispatchAction({ type: 'UPDATE_PROFILE', ... })` | Updates `playersPrivate` in `RoomManager`, returns updated state | Works inside room, **but** `Lobby` doesn't sync `playerId` when switching from Guest to Google in `ProfileModal`. |
| **Host Action Authorization (`api/rooms/action`)** | Only shows Deal / Add Bot / Deck Toggle to `isHost` in UI | `addBotPlayer` checks `initiator.isHost`; **`startGame`, `startNextRound`, `resetGame`, `setMaxPlayers`, `setDeckType` DO NOT check `isHost`!** | **Critical Authorization Gap:** Any non-host player or external caller can start, reset, or reconfigure a room via HTTP POST or WS. |
| **Dealing Guard (`RoomManager.playCard`)** | `DealerMachine` overlays the table for 2.4s (`isDealing: true`) | `RoomManager.playCard` checks `status === 'in_progress'` and `trickResolving`, **but never checks `session.state.isDealing`!** | **Timing Exploit:** API/WS callers can play cards while the deal animation is still running. |
| **DB Cold-Start Consistency (`RoomManager`)** | Expects actions (`START_GAME`, `PLAY_CARD`, `RESET_GAME`) to work anytime | `ensureSession` loads from DB, **but** `startGame`, `playCard`, `resetGame`, `startNextRound`, `sendChatMessage` use `activeRooms.get(roomId)` directly | If memory misses (e.g., serverless reload), those methods return `false` / `Room not found` even when the room exists in DB (`api/rooms/action` calls `ensureSession`, except `ws` calls methods directly). |
| **Timer Cleanup (`RoomManager`)** | Expects clean transitions on New Round / Reset | Uses raw `setTimeout` for dealing (2.4s), trick resolution (1.8s), and bot turns (1.1s) with **no cancellation/epoch token** | **Race Condition:** Calling `resetGame` or `startGame` while a trick-resolution `setTimeout` is pending causes the stale callback to overwrite the newly dealt game state! |
| **Turn Countdown Auto-Play (`GameTable.tsx:227`)** | `setTurnCountdown((prev) => { ... dispatchAction(...); })` | Expects a single `PLAY_CARD` when 15s timer expires | **React 19 Anti-Pattern:** Calling async `fetch` inside a `setState` updater runs twice in StrictMode and captures stale closures (`gameState`). Must use a dedicated `useEffect` on `turnCountdown === 0`. |
| **Mobile Chat Auto-Scroll (`GameTable.tsx:1448, 1529`)** | Attaches `ref={chatScrollRef}` to both mobile drawer and desktop sidebar | N/A | On mobile (`< 1024px`), `chatScrollRef.current` points to the hidden desktop sidebar, so mobile chat fails to scroll automatically. |

---

## 2. Auth & Admin API Comparison

| Feature / Flow | Frontend Behavior | Backend Behavior | Discrepancy / Bug Found |
|---|---|---|---|
| **Google Auth** | `signInWithGooglePopup` via Firebase Auth (`lib/auth/google-client.ts`) + fake `"Quick test email"` (`ProfileModal.tsx`) | Accepts unverified `email`/`googleId` in `POST /api/auth` `GOOGLE_SIGN_IN` | Frontend uses Firebase Auth, backend doesn't verify Firebase `idToken`; fake test email bypass exists in UI. |
| **Phone OTP** | Sends phone, displays `"Demo Code: 1234"`, asks for 4 digits | Returns `demoOtp: '1234'`, accepts `'1234'` or any 4-char string | Completely mocked/broken verification on both sides. |
| **Password Auth** | `ProfileModal` lets users set a 4-char password (`"log in from any device"`) | `SET_PASSWORD` hashes with unsalted SHA-256; **no login action exists** | Frontend promises cross-device password login, backend has no endpoint to verify passwords! |
| **User Stats (`GET /api/auth`, `RECORD_GAME_STATS`)** | Client increments `localStorage` and posts `{ userId, isSafe, isBhabhi, isGuest }` | Trusts client flags & `userId` with no auth cookie; returns `passwordHash` field inside `user` JSON | Exposes `passwordHash` in API responses and allows arbitrary stat tampering. |
| **Admin Settings (`GET/POST /api/admin/settings`)** | `ThemeContext` polls `GET /api/admin/settings` every 3.5s; Admin page saves raw passkey in `sessionStorage` and hints `admin777` | `GET` returns public `stats` (`totalUsers`, `totalRooms`, `totalGamesPlayed`) without auth; `POST` checks plain `!==` against `ADMIN_PASSKEY || 'admin777'` | Public metrics leak, hardcoded default credential in source & UI, and 3.5s polling overwrites user's personal Lobby `TableCustomizer` selections. |
| **Deck & Card Styles (`types.ts` vs `CardView.tsx`)** | `TableCustomizer` shows 6 decks; `Admin` shows 7 decks; `types.ts` lists 8 decks | N/A (client rendering) | `royal-gold` deck and `imperial-ruby` back exist in `types.ts` without UI styles in `CardView.tsx`. |

---

## 3. Summary of Synchronization Fixes Required
1. Enforce server-side `isHost` checks, `isDealing` guard, `dealEpoch` timer cancellation, `LEAVE_ROOM`, and `ensureSession()` across `RoomManager`.
2. Unify `playerId`, bind `avatarUrl` consistently, fix `GameTable` turn-timer React effect and dual `chatScrollRef`.
3. Add server-verified Firebase `idToken`, cryptographic OTPs, `scrypt` password signup/signin, HMAC `HttpOnly` session cookies, and strip `passwordHash` from API responses.
4. Separate Admin global defaults from User personal theme/card preferences in `ThemeContext`.
