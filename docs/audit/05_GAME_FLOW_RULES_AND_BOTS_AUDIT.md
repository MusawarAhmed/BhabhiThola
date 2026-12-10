# End-to-End Game Flow, Rules & Bot Engine Audit

**Scope:** Complete player journey from Sign-Up / Guest Entry → Lobby → Room Creation/Join → Deal → Every Official Bhabhi Thola Rule → Bot Strategy → Next Round / Game Over (`/lib/game/engine.ts`, `/lib/game/room-manager.ts`, `/app/api/test-engine/route.ts`, `/components/*`).

---

## 1. End-to-End Player Journey Audit

| Stage | Expected Flow | Verified Behavior & Gaps |
|---|---|---|
| **1. First Visit / Sign-Up** | Visitor sees `AuthGate` (`Google Sign-In`, `Email & Password`, or `Guest - 2 free games`), enters Lobby with synced profile | **Gap:** Currently `AuthGate` only offers Google or Guest (no Email/Password login). Also `playerId` in `page.tsx` doesn't match `bhabhi_user_profile.id`. |
| **2. Lobby Setup & Room Join** | Host picks capacity (`2–8`), deck (`52` or `104`), table/card style -> creates room with unique 6-char code; Friends verify room via live code detection and join same room | **Gap:** `TableCustomizer` changes get reverted after 3.5s by Admin polling; leaving a room doesn't remove the player from `playersPrivate`. |
| **3. Waiting Room & Bots** | Host adds bots (`+ Bot`) up to `maxPlayers` and clicks `DEAL` once `players >= 2`; non-hosts see `Open Seat` and wait for Host | **Gap:** Non-hosts could bypass UI and send `START_GAME` / `SET_DECK_TYPE` / `SET_MAX_PLAYERS` directly to `/api/rooms/action`. |
| **4. Shuffling & Dealing** | Host starts round -> `DealerMachine` runs 2.4s deal animation -> cards dealt evenly (`52` or `104`), sorted by Suit/Rank -> holder of **Ace of Spades (`A♠`)** becomes lead | **Gap:** `RoomManager.playCard` does not reject plays during the 2.4s `isDealing` window; `resetGame` / `startGame` can collide with pending `setTimeout` callbacks. |
| **5. Trick 1 (Opening Safety)** | Holder of `A♠` must lead `A♠`. Other players follow Spades if held, or discard any off-suit card **without causing a Thola**. Highest Spade leads Trick 2. | **Verified Correct:** `canPlayCard()` enforces `A♠` lead; `evaluateTrick()` checks `isFirstTrickOfGame` and skips Thola evaluation on Trick 1! |
| **6. Follow Suit & Thola** | Subsequent tricks require following `suitLed` if held. If a player has 0 cards of `suitLed`, they may throw any card (`THOLA!`). Trick ends immediately; holder of highest card of `suitLed` picks up all cards in trick and leads next. | **Verified Correct:** `hasTholaOccurred` ends trick immediately; `evaluateTrick` finds `highestPlay` of `suitLed`, adds `allCardsInTrick` to `penalizedPlayer` sorted hand, and sets `penalizedPlayer` as next lead. Also records `suitLed` in `brokenSuits`. |
| **7. Consecutive Thulla Relief** | If a player receives 2 consecutive Tholas in a row, they draw 1 random card from the next clockwise active player (if >1 card) for suit diversity, and the lead passes to the Thola giver / next clockwise player. | **Verified Correct:** Tracked via `consecutiveTholaPlayerId` & `consecutiveTholaCount >= 2` in `room-manager.ts:864-905`. |
| **8. Power Card Rule** | If a player plays their **last card** and that card **WINS the trick** (highest of `suitLed`), they hold power and cannot become Safe yet—they must draw 1 card from the next clockwise active player and lead next. | **Verified Correct:** Implemented in `room-manager.ts:779-810`. Edge case: if `donor` only had 1 card and loses it to `winner`, `donor` drops to 0 cards and becomes Safe (`winner` keeps playing). Also `check` ensures if `donor` was the only other player, `winner` becomes Bhabhi cleanly. |
| **9. Becoming SAFE & Declaring BHABHI** | Players with 0 cards (who neither took a Thola nor triggered Power Card) become `SAFE` and are skipped in turn order. Play continues until 1 player remains with cards -> declared `BHABHI` (`status: 'game_over'`). | **Verified Correct:** `remainingUnsafe.length <= 1` declares `bhabhiPlayer` and skips safe players via `getNextActivePlayer` & `getNextClockwiseLead`. |
| **10. Round Complete & Replay** | `GameOverModal` celebrates Safe finishers and spotlights the Bhabhi loser; Host can switch deck mode and click `Deal Round N+1`, or players can `Leave`. Stats are saved. | **Gap:** Guest trial quota & stats were trusted blindly from client payload; `onLeave` didn't notify server. Also `maxRounds` (`5`) clamp meant round counter capped at `5/5` while allowing further rounds. |

---

## 2. Bot AI Strategy Audit (`getSmartBotMove` in `/lib/game/engine.ts`)

1. **Opening (`isFirstTrickOfGame && !suitLed`):** Finds and plays `SPADES-A` immediately.
2. **Leading a New Trick (`!suitLed`):**
   - Avoids `brokenSuits` (suits where an opponent already threw a Thola!).
   - Picks the **longest unbroken suit** and leads its **lowest-value card** to pass the lead away safely.
3. **Following Suit (`matchingCards.length > 0`):**
   - *If a Thola already occurred:* Plays the highest legal card strictly **under** the current `highestSuitInTrick` so it sheds risk without becoming the Thola victim.
   - *If Trick 1 or Last Player:* Safe to dump its **highest** card of the suit led!
   - *If middle position:* Sheds highest card under current table max if available, otherwise plays lowest card to minimize Thola exposure.
4. **Void in Suit Led (`matchingCards.length === 0` -> Thola Opportunity):**
   - Dumps its single **highest-value card** (`A`, `K`, `Q`, etc.) to eliminate future risk.

**Bot Verification Edge Case Found:**
- In `double` deck mode (`104 cards`), if `findAceOfSpadesHolder` finds one of the two `A♠` holders, the second `A♠` exists in the deck—`canPlayCard` allows `SPADES-A` on Trick 1 lead, and `evaluateTrick` handles equal values (`value > highestPlay.card.value` means first-played wins ties), which is clean and deterministic.
- However, in `RoomManager.checkAndTriggerBotTurn`, bot delays (`1100ms`) lacked an epoch check: if the host clicked `Reset` while a bot was thinking, the bot could fire `playCard` on the stale trick! Adding `dealEpoch` eliminates this completely.
