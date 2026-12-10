# Admin vs. User Control Boundaries Audit

**Scope:** Clear separation of duties between **Site Administrator** (`/admin` & `/api/admin/settings`), **Room Host** (table creator in `Lobby` / `GameTable`), and **Players / Guests**, plus server-side enforcement gaps.

---

## 1. Control & Responsibility Matrix

| Capability | Site Admin (`/admin`) | Room Host (Creator) | Joined Player / Guest | Current Code Status |
|---|---|---|---|---|
| **Global Default Felt Theme** | **YES** (Site-wide default) | No (only personal view or room view) | Personal override only (in-browser) | **Conflict:** User `TableCustomizer` choices in Lobby get overwritten after 3.5s by `ThemeContext` polling Admin API! |
| **Global Default Card Deck & Back** | **YES** (Site-wide default) | No | Personal override only (in-browser) | **Conflict:** Same 3.5s polling overwrite bug in `ThemeContext`. |
| **Global Default Site Language** | **YES** (Site-wide default) | No | Personal override (header selector) | **Conflict:** Same 3.5s polling overwrite bug if user changes language in Lobby! |
| **Animation Physics & Default Audio Pack** | **YES** | No | Can mute/unmute local SFX in `GameTable` | Works cleanly; add user mute persistence (`localStorage`). |
| **Tournament / Event Broadcast Ticker** | **YES** (Create, edit, toggle banner) | No | View only | Works cleanly. |
| **Platform Metrics (`totalUsers`, `totalRooms`, `totalGamesPlayed`)** | **YES** (Authenticated only) | No | No | **Gap:** Currently `GET /api/admin/settings` leaks `stats` publicly without admin authentication! |
| **Room Capacity (`2–8 Players`)** | No | **YES** (Lobby setup + waiting table) | View only | **Gap:** `RoomManager.setMaxPlayers` does not check `initiator.isHost` server-side! |
| **Room Deck Mode (`Single 52` vs `Double 104`)** | No | **YES** (Lobby + Waiting + Game Over) | View only | **Gap:** `RoomManager.setDeckType` does not check `initiator.isHost` server-side! |
| **Add AI Bots (`+ Bot`)** | No | **YES** (Waiting state only) | No | `addBotPlayer` checks `isHost`, **but doesn't check `status === 'waiting'`**! |
| **Deal / Start Match / Start Next Round / Reset Room** | No | **YES** | No | **Gap:** `startGame`, `startNextRound`, `resetGame` do NOT check `initiator.isHost` server-side! |
| **Personal Profile (Alias, Avatar, Gender, Auth)** | No | Own profile only | Own profile only | **Gap:** No session ownership verification on `/api/auth` `UPDATE_PROFILE` or `SET_PASSWORD`. |
| **Hand Controls (Sort Suit/Rank, Select/Play Card, Local Mute, Chat)** | No | Own hand only | Own hand only (when turn & not dealing) | **Gap:** `PLAY_CARD` does not check `isDealing === false`. |

---

## 2. Admin Security & Isolation Issues
1. **Hardcoded Default Passkey Leak:** `"admin777"` is hardcoded as a fallback in `app/api/admin/settings/route.ts` and openly advertised inside `Lobby.tsx` (`title="... (Passkey: admin777)"`) and `app/admin/page.tsx` (`placeholder="Enter passkey (default: admin777)"`).
   - **Fix:** Remove all hardcoded passkey hints from Lobby, Admin UI, and error messages. If `ADMIN_PASSKEY` is set via environment secret, validate against it using `crypto.timingSafeEqual` over SHA-256 hashes. If `ADMIN_PASSKEY` is unset, support a secure **first-run Director Setup** (stores salted `scrypt` passkey hash in `site_settings` / server memory only when zero admin passkey is configured) + issue an **HMAC-signed `HttpOnly` cookie (`bhabhi_admin_session`)** instead of keeping raw credentials in browser `sessionStorage`.
2. **Public Metrics Exposure:** Gate `stats` inside `GET /api/admin/settings` behind verified admin session authentication.
3. **Host Spoofing Prevention:** Require verified `initiatingPlayerId` matching a host seat (`player.isHost === true`) for `START_GAME`, `START_NEXT_ROUND`, `RESET_GAME`, `SET_MAX_PLAYERS`, `SET_DECK_TYPE`, and `ADD_BOT` (also restricted to `waiting` / `game_over` as appropriate).
4. **Admin vs. User Preference Layering in `ThemeContext`:**
   - Store server-fetched admin defaults separately from user personal overrides (`bhabhi_user_theme_override`, `bhabhi_user_card_override`, `bhabhi_user_lang_override`).
   - When Admin updates global settings (`adminVersion` / timestamp changes) or user clicks "Use House Style", sync smoothly; otherwise preserve the user's explicit table/card/language choices across the 3.5s sync poll!
