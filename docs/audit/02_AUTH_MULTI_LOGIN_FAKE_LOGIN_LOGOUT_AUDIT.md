# Authentication, Multi-Login, Fake Login & Logout Audit

**Scope:** `/app/api/auth/route.ts`, `/lib/auth/google-client.ts`, `/app/page.tsx`, `/components/Lobby.tsx`, `/components/StartFlow.tsx`, `/components/ProfileModal.tsx`, `/components/GameTable.tsx`.

---

## 1. Fake / Unverified Login Vulnerabilities

### Finding 1.1 — Unverified `"Quick Test Email"` & Forged `GOOGLE_SIGN_IN`
- **Location:** `components/ProfileModal.tsx` (lines 221–275, 821–877) & `app/api/auth/route.ts` (lines 137–234).
- **Issue:**
  1. `ProfileModal` exposes a `"Quick test email"` form (`showGooglePrompt`) that submits any typed email straight to `POST /api/auth` with `action: 'GOOGLE_SIGN_IN'` without performing Google/Firebase authentication.
  2. `app/api/auth/route.ts` (`GOOGLE_SIGN_IN`) blindly trusts `body.email`, `body.name`, and `body.googleId` without verifying any signed Firebase ID token (`idToken`) or Google JWT signature. Even when `body.credential` is passed, it only base64-decodes the middle payload (`parts[1]`) without checking the cryptographic signature or audience!
- **Impact:** Anyone can impersonate any Google user by email, steal their VIP stats, and bypass the 2-game guest trial limit.
- **Fix:**
  - Remove `"Quick test email"` fake login UI completely.
  - Require a real Firebase Auth `idToken` (`user.getIdToken()`) in `lib/auth/google-client.ts` and verify it server-side against Google's Identity Toolkit / Firebase token verification endpoint (`identitytoolkit.googleapis.com/v1/accounts:lookup` with project `apiKey` or Google `tokeninfo`), checking `email_verified` and matching `uid`/`email` before issuing an authenticated server session.

### Finding 1.2 — Fake / Hardcoded Phone OTP (`1234` + Any 4-Character Bypass)
- **Location:** `app/api/auth/route.ts` (lines 237–262) & `components/ProfileModal.tsx` (lines 278–364).
- **Issue:**
  1. `PHONE_SEND_OTP` does not generate or store an OTP; it always returns `demoOtp: '1234'`.
  2. `PHONE_VERIFY_OTP` checks `if (code !== '1234' && code.length !== 4)` — meaning **any 4-character string** (`"0000"`, `"abcd"`, `"9999"`) is accepted as a valid OTP!
- **Impact:** Zero verification on phone login; instant account takeover for any phone number.
- **Fix:**
  - Generate a cryptographically random 6-digit OTP server-side (`crypto.randomInt(100000, 999999)`), store its SHA-256 digest with a 5-minute expiration and max-5-attempt lockout per phone number in server memory / DB.
  - Because no SMS provider (e.g., Twilio) is configured in this environment, do **not** claim an SMS was sent to a carrier; clearly label the Sandbox Verification flow in preview mode or surface the generated challenge cleanly only when SMS delivery is not configured, and strictly validate the exact 6-digit code with `timingSafeEqual` + rate/attempt limits.

### Finding 1.3 — Unsalted SHA-256 Password Hashing & Missing Password Sign-In
- **Location:** `app/api/auth/route.ts` (lines 9–11, 375–397) & `components/ProfileModal.tsx` (lines 367–412).
- **Issue:**
  1. `hashPassword` uses plain unsalted `crypto.createHash('sha256').update(pass).digest('hex')`.
  2. `SET_PASSWORD` accepts any `userId` with no proof the caller is authenticated as that user.
  3. There is **no `PASSWORD_LOGIN` / `EMAIL_AUTH` endpoint or UI** anywhere in the app—setting a password advertised `"log in from any device"` (`ProfileModal.tsx:396`) could never actually be used to log back in!
- **Fix:**
  - Replace SHA-256 with `crypto.scryptSync(password, salt, 64)` using a unique 16-byte random salt per user (`salt:hash`) and `crypto.timingSafeEqual` on verification.
  - Implement real `EMAIL_SIGNUP` and `PASSWORD_LOGIN` flows (supporting login by email/phone/alias + password) with minimum 8-character password requirement and authenticated session ownership checks on `SET_PASSWORD`.

---

## 2. Multiple Login & Identity Split Bugs

### Finding 2.1 — Disconnected `sessionStorage` (`bhabhi_player_id`) vs. `localStorage` (`bhabhi_user_profile`)
- **Location:** `app/page.tsx` (lines 46–52) vs. `components/Lobby.tsx` (lines 71–129) vs. `components/GameTable.tsx` (lines 185–211).
- **Issue:**
  1. `app/page.tsx` generates a separate `player_<rand>` ID in `sessionStorage` and passes that as `playerId` to `Lobby` and `GameTable`.
  2. Meanwhile, `Lobby` and `ProfileModal` store user accounts (`guest_<rand>`, `google_<uid>`, `phone_<num>`) in `localStorage` under `bhabhi_user_profile`.
  3. **Consequence:** A Google-authenticated player creates rooms and holds seats under `player_abc123`, while their match stats (`RECORD_GAME_STATS`) are posted to `google_xyz789`. Even worse, `app/page.tsx` still contains dead legacy Google redirect query-param parsing (`?auth_success=google&email=...`) from before Firebase Popup OAuth was introduced—an open client-side spoofing vector!
- **Fix:**
  - Remove the insecure URL query-param `?auth_success=google` handler from `app/page.tsx`.
  - Unify identity: When signed in (or initialized as guest), `playerId` across `page.tsx`, `Lobby`, `ProfileModal`, and `GameTable` derives from the active authenticated user's canonical ID (`user.id`). If the user opens a second tab to test two players locally, they can either sign into a different account or start an explicit separate guest tab session without silently corrupting stats.
  - Bind API mutations (`UPDATE_PROFILE`, `SET_PASSWORD`, `RECORD_GAME_STATS`, `GET /api/auth`) to a server-issued **HMAC-SHA256 `HttpOnly` session cookie** (`bhabhi_session`) so one user cannot overwrite another user's profile or stats by passing a different `userId` in JSON.

### Finding 2.2 — Client-Only Guest Trial Limit Bypass
- **Location:** `components/Lobby.tsx:187`, `components/GameTable.tsx:196`, `components/ProfileModal.tsx:473`.
- **Issue:** `guestGamesPlayed` is incremented in `localStorage` and trusted from the client (`POST /api/auth` `GUEST_LOGIN` even accepts `body.guestGamesPlayed`, and `RECORD_GAME_STATS` trusts client `isGuest`, `isSafe`, `isBhabhi` flags). Deleting `localStorage` resets the guest counter immediately.
- **Fix:** Track `guestGamesPlayed` server-side by authenticated session / signed guest cookie (`bhabhi_guest_id`) as well as user record, so refreshing or clearing `localStorage` does not trivially reset the server-recorded guest quota for an active cookie session, and strip `passwordHash` from all API responses!

---

## 3. Broken Logout Audit

### Finding 3.1 — Incomplete Logout in `ProfileModal.tsx`
- **Location:** `components/ProfileModal.tsx` (lines 457–471).
- **Defects Identified:**
  1. Removes `bhabhi_user_profile` from `localStorage`, **but leaves `bhabhi_auth_chosen`**, so refreshing or returning to Lobby skips `AuthGate` and auto-creates a guest silently.
  2. Never clears `sessionStorage.getItem('bhabhi_player_id')` or server session cookie.
  3. Never notifies parent `Lobby` or `GameTable` via `onProfileUpdated` or `onLogout`! If a user clicks **Log Out** inside `ProfileModal` and closes the modal, `Lobby` still displays their old VIP name/Google status until a full page reload.
  4. Never leaves an active game room or closes WebSocket / SSE connections if logged out while seated at a `GameTable`.
  5. Lobby header has no direct **Sign Out** button—users have to open VIP Profile -> Tab 2 -> Log Out.
- **Required Fix:**
  - Add `POST /api/auth` `{ action: 'LOGOUT' }` to clear server `HttpOnly` session cookies.
  - Implement a centralized `performFullLogout()` flow:
    1. Calls `POST /api/auth` (`LOGOUT`) + `signOutGoogle()` (Firebase Auth).
    2. Leaves any active room cleanly (`POST /api/rooms/action` `LEAVE_ROOM`) and closes WS/SSE listeners.
    3. Clears `bhabhi_user_profile`, `bhabhi_auth_chosen`, and `bhabhi_player_id`.
    4. Propagates `onLogout` up to `Lobby` / `page.tsx`, immediately transitioning the UI back to `AuthGate` cleanly with zero stale state.
  - Expose a clear **Sign Out** button both in the Lobby header (for authenticated users) and in `ProfileModal`.
