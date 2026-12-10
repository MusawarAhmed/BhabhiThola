# Bhabhi Thola — End-to-End Audit, Modernization & Verification Walkthrough

## Overview
Bhabhi Thola has been audited across five comprehensive review documents (`docs/audit/01_DESIGN_AUDIT.md` through `docs/audit/05_GAME_FLOW_RULES_AND_BOTS_AUDIT.md`), redesigned with a luxury South Asian card-parlor aesthetic, hardened across authentication, session management, admin controls, and multiplayer room state, and verified end-to-end.

### Verified Audit Documents
- `docs/audit/01_DESIGN_AUDIT.md` — Typography (`Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`), CSS keyframes, responsive `375px`/`1440px` table layout, bespoke vector suits/medallions (`CardView`), and clean parlor branding.
- `docs/audit/02_AUTH_MULTI_LOGIN_FAKE_LOGIN_LOGOUT_AUDIT.md` — Removal of fake/spoof logins, real Firebase ID token verification, `scrypt` password hashing, signed HMAC cookies + Bearer tokens, and full logout clearing.
- `docs/audit/03_FRONTEND_BACKEND_COMPARISON.md` — Alignment of frontend actions, `GameState` isolation, SSE streams, and API contracts.
- `docs/audit/04_ADMIN_VS_USER_CONTROLS.md` — Strict separation between global Director House Defaults (`/admin`) and local personal table/card preferences (`ThemeContext`), plus host-only table configuration boundaries.
- `docs/audit/05_GAME_FLOW_RULES_AND_BOTS_AUDIT.md` — Complete Ace-of-Spades opening, Trick 1 safe rule, Thola penalty, Power Card relief, dealing lock, timer epoch cancellation, and smart bot decision verification.

---

# Security Summary

- **Cryptographically Signed Session & Admin Tokens (`lib/auth/session.ts`)**: All authenticated sessions (`bhabhi_session`) and admin sessions (`bhabhi_admin_session`) use HMAC-SHA256 signed tokens with expiration enforcement (`verifySessionToken`) and `HttpOnly` + `SameSite` cookie flags alongside `Authorization: Bearer` headers for cross-origin iframe resilience.
- **Real Identity & Password Verification (`app/api/auth/route.ts`, `lib/auth/google-client.ts`)**:
  - Removed legacy query-string Google spoofing (`?auth_success=google`) and client demo quick-login bypasses.
  - `GOOGLE_SIGN_IN` verifies Firebase `idToken` server-side via Google Identity Toolkit (`accounts:lookup`) before issuing a session.
  - `EMAIL_SIGNUP`, `PASSWORD_LOGIN`, and `SET_PASSWORD` hash passwords using `crypto.scryptSync` with 16-byte random per-user salts and constant-time comparison (`crypto.timingSafeEqual`). Sensitive `passwordHash` values are stripped via `sanitizeUser`.
  - `PHONE_SEND_OTP` generates cryptographically random 6-digit codes hashed with HMAC, enforcing a 5-minute TTL and 5-attempt lockout, with explicit preview-mode metadata when no SMS provider is configured.
  - `LOGOUT` revokes client tokens and clears `bhabhi_session`.
- **Authenticated Profile & Server-Validated Match Stats (`app/api/auth/route.ts`)**: `UPDATE_PROFILE`, `SET_PASSWORD`, and `RECORD_GAME_STATS` require a valid authenticated session (`getAuthenticatedSession`). When a `roomId` is supplied, `RECORD_GAME_STATS` verifies the match is actually in `game_over` state, derives `isSafe`/`isBhabhi` from authoritative server room state, and deduplicates repeat submissions per round.
- **Director Studio Authentication & Least Privilege (`app/api/admin/settings/route.ts`, `app/admin/page.tsx`)**:
  - Removed hardcoded default passkeys (`admin777` fallback removed). Supports `ADMIN_PASSKEY` environment configuration or first-run `SETUP_ADMIN_PASSKEY` hashed with `scrypt`, verified with constant-time comparison.
  - Platform aggregate `stats` in `GET /api/admin/settings` are omitted unless the caller presents a valid admin session; all settings mutations (`POST /api/admin/settings`) require admin authorization except `VERIFY_KEY`, `SETUP_ADMIN_PASSKEY` (only when unconfigured), and `ADMIN_LOGOUT`.
  - Admin session tokens remain in React memory only (no `sessionStorage` token storage).
- **Multiplayer Room & Host Boundaries (`lib/game/room-manager.ts`, `app/api/rooms/route.ts`, `app/api/rooms/action/route.ts`)**:
  - Non-host players attempting `ADD_BOT`, `START_GAME`, `RESET_GAME`, `START_NEXT_ROUND`, `SET_DECK_TYPE`, or `SET_MAX_PLAYERS` are rejected with HTTP `403`.
  - Room capacity (`maxPlayers`), waiting/dealing guards (`isDealing`), turn ownership, and card-legality checks are enforced server-side. Public `PlayerPublic` state omits opponent `cards` arrays (`myCards` is scoped exclusively to the requesting player).

---

## PoC Verification

All checks below were executed directly against the compiled production build and live server on `http://127.0.0.1:3000` (`npm run build`, `npx tsc --noEmit`, and live HTTP verification):

1. **Build & Type Safety Verification**:
   - `npm run build` (`compile_applet`): Succeeded with exit code `0`.
   - `npx tsc --noEmit` (`lint_applet`): Succeeded with exit code `0` (zero TypeScript errors).
   - Note: `npm audit` could not execute offline lockfile inspection because the repository uses `bun.lock` rather than `package-lock.json`.

2. **SSR Routes & UI Copy Cleanliness**:
   - `GET /` -> `200 OK` (renders `Bhabhi Thola` with `Cinzel`, `Plus Jakarta Sans`, `JetBrains Mono`; zero leaked internal strings).
   - `GET /admin` -> `200 OK` (renders Director Studio gate without exposing default passkeys or database host copy).

3. **Game Engine Self-Test (`GET /api/test-engine`)**:
   - Returned `200 OK` with `"status": "ok"`, 52-card deal verification (`[13,13,13,13]`), Ace of Spades starter check, `botAvoidsTholaPenalty.success === true`, `botDumpsDangerousHighCardOnThola.success === true`, `safePlayerExcludedFromNextTurn.success === true`, and `winnerBecomesSafeLeadPassesClockwise.success === true`.

4. **Authentication, Fake Login Rejection, OTP & Logout Verification (`/api/auth`)**:
   - `GET /api/auth` (unauthenticated) -> `200 OK`, `{ "authenticated": false, "user": null }`.
   - `POST /api/auth` (`GOOGLE_SIGN_IN` without verified `idToken`) -> `401 Unauthorized`.
   - `POST /api/auth` (`GUEST_LOGIN`) -> `200 OK`, issues `sessionToken` and `Set-Cookie: bhabhi_session=...`.
   - `POST /api/auth` (`EMAIL_SIGNUP`) -> `200 OK`, `passwordHash` omitted from payload.
   - `POST /api/auth` (`PASSWORD_LOGIN` with wrong password) -> `401 Unauthorized`; valid password -> `200 OK` + `sessionToken`.
   - `GET /api/auth` (`Authorization: Bearer <token>`) -> `200 OK`, `{ "authenticated": true }`.
   - `POST /api/auth` (`UPDATE_PROFILE` unauthenticated) -> `401 Unauthorized`; authenticated -> `200 OK`.
   - `POST /api/auth` (`PHONE_SEND_OTP` -> wrong code `000000` -> `401 Unauthorized`; valid 6-digit code -> `200 OK`).
   - `POST /api/auth` (`LOGOUT`) -> `200 OK`, clears `bhabhi_session=;`.

5. **Admin Boundary Verification (`/api/admin/settings`)**:
   - Unauthenticated `GET /api/admin/settings` -> `200 OK`, `stats` omitted (`undefined`), `adminAuthStatus.isAdmin: false`.
   - Unauthenticated `POST /api/admin/settings` (`UPDATE_THEME`) -> `401 Unauthorized`.
   - `POST /api/admin/settings` (`VERIFY_KEY` with legacy `"admin777"`) -> `401 Unauthorized`.

6. **Multiplayer Room, Host Authorization, Bot Play & SSE Stream (`/api/rooms`, `/api/rooms/action`, `/api/rooms/stream`)**:
   - `POST /api/rooms` -> `200 OK` created 4-seat single-deck room (`room_ylkzjk`).
   - `GET /api/rooms?roomId=...&playerId=...&playerName=SecondPlayer` -> `200 OK` joined seat 2/4.
   - Non-host `POST /api/rooms/action` (`ADD_BOT`, `START_GAME`, `SET_MAX_PLAYERS`, `SET_DECK_TYPE`) -> `403 Forbidden`.
   - Host filled remaining seats with bots (`4/4`); 5th player join attempt -> `403 Forbidden` (room full).
   - `LEAVE_ROOM` cleanly vacated non-host seat (`3/4`) and host added replacement bot (`4/4`).
   - `START_GAME` -> `200 OK`, `status: "in_progress"`, `isDealing: true`, opponent `cards` omitted from `players`.
   - `PLAY_CARD` during `isDealing === true` -> `400 Bad Request`.
   - After dealing completed (`isDealing: false`), bot turns and trick state progressed cleanly (`logs` updated, cards played into trick).
   - Premature `RECORD_GAME_STATS` while room not `game_over` -> `400 Bad Request`.
   - `GET /api/rooms/stream` -> `200 OK` (`text/event-stream`) emitting initial room snapshot.
