# KMates — Dual-Mode Multiplayer Party & Board Game Platform

A polished, mobile-first tabletop and party game website that runs seamlessly **online across multiple devices** (via Supabase Anonymous Auth, Realtime Broadcast + Presence, and strict RLS anti-cheat isolation) and **locally on a single shared device** (zero login, offline Pass-and-Play with Hold-to-Reveal privacy shields and AI bots).

## Playable Games (24 / 24 Complete Dual-Mode Catalog)

### Phase 1
- **Mr. White** — Secret word distribution, Undercover roles for larger groups, turn-by-turn clue timeline, secret or table voting, Mr. White's dramatic final guess, and local Pass-and-Play peeks.
- **Codenames** — Red/Blue agency setup, isolated Spymaster 5×5 keycard (RLS-protected online, Hold-to-Reveal peek locally), single-word clue validation, and 3D spring card flips.
- **A Fake Artist Goes to New York** — DPR-clamped HTML5 Canvas (`touch-action: none` + Pointer Events), ~40ms throttled live stroke streaming over Supabase Realtime Broadcast, 2 rounds of single strokes, accusation voting, final guess, and PNG artwork export.
- **Ular Tangga (Snakes & Ladders)** — Animated 10×10 tabletop board with custom SVG ladders & snakes, 3D tumbling dice, GPU tile-by-tile piece hops & snake/ladder glides, exact-100 bounce-back, bonus-6 rolls, and optional AI bots.
- **Ludo** — Authentic 15×15 cross-track board, 4 corner yards, safe star tiles, tile-by-tile hopping tokens, capture knock-out animations, triple-6 forfeit rule, home stretch columns, and tactical AI bots.

### Phase 2
- **Spyfall** — 28 public-safe locations with 7 thematic roles each, interactive strike-off location grid, interrogation tracker, emergency voting, and Spy final location deduction.
- **Wavelength** — Draggable 180° brass spectrum dial (`touch-action: none` + Pointer Events), Psychic-only target isolation, Team Battle (with Left/Right bonus call) & Co-op mode, and animated reveal.
- **Just One** — Cooperative mystery word solving with Guesser word isolation, automatic duplicate/stem clue cancellation, manual variant flagging, and deck penalty rules.
- **Connect 4** — 7×6 spring-animated gravity cabinet with thumb-friendly column drop controls and a tactical depth-5 Alpha-Beta Minimax AI bot.

### Phase 3 + Bilingual English / Bahasa Indonesia
- **Love Letter** — Authentic 16-card court deduction with Countess enforcement, Priest private peeks, Baron comparisons, Handmaid shields, and court AI bots.
- **Skull** — Hidden coaster-stacking bluff game with escalating bids, own-mat-first flipping, and permanent disc elimination.
- **Liar's Dice** — Hidden dice cups with wild 1s, escalating bids, simultaneous cup reveals, and probability-aware bluffing bots.
- **Blackjack** — Multi-seat tabletop 21 against an automated dealer (hole card isolated in `serverSecrets`), 3D card deals/flips, Hit/Stand/Double Down, 3:2 natural payouts, and basic-strategy bots.
- **Auto Language Detection (`EN` / `ID`)** — Automatically picks Bahasa Indonesia or English from the device's browser locale (defaulting to English) with a 1-tap `EN / ID` toggle in the header and Settings modal.

### Phase 4
- **One Night Ultimate Werewolf** — Guided sequential Night powers (Werewolf, Minion, Seer, Robber, Troublemaker, Drunk, Insomniac), 3 hidden Center Cards, Dawn voting, and Before → After swap debrief.
- **Herd Mentality** — 60 bilingual EN/ID crowd prompts, secret answer grouping, interactive host synonym merging, and the Pink Cow outlier penalty.
- **Cockroach Poker** — 6 original tabletop critters, private hands with fan lift, TRUE/FALSE challenges, Peek & Pass onward chains, and 4-of-a-kind swarm elimination.
- **Chess** — Full 8×8 tactical chess with castling, en passant, pawn promotion, check/checkmate/stalemate detection, Flip Board, and a depth-3 Alpha-Beta AI bot.

### Phase 5 + 60fps Motion & Match Series Upgrade
- **Desert Derby (Camel Up)** — 16-space desert perimeter circuit with authentic camel stacking (bottom camel carries the entire stack!), GPU tile-by-tile stack hopping, Pyramid 3D dice shaker, Leg Bet tickets (5/3/2), Oasis (+1) & Mirage (-1) tiles, secret Overall Winner/Loser wagers, and smart AI bettor bots.
- **Telestrations** — Bilingual secret prompts, DPR-clamped vector touch SketchPad, rotating draw-and-guess sketchbook chains, local Pass-the-Device privacy gates, and an interactive Gallery Showcase Carousel with favorite voting.
- **Monikers** — 36 original bilingual cards played across 3 escalating rounds (**Describe → One Word → Charades**) using the exact same 20-card pool, timed turns, and big thumb-friendly Got It / Skip buttons.
- **The Resistance: Avalon** — Hidden Merlin / Loyal Servants vs Assassin / Minions of Mordred roles (strict RLS isolation online + Hold-to-Reveal locally), 5 Quests, team voting with 5-reject deadlock rule, secret Success/Fail quest ballots, and the Assassin's dramatic final Merlin shot.
- **60fps Motion Choreography & Dynamic Match Settings** — GPU-only (`transform`, `opacity`) tile-by-tile board hopping, central-deck `DealtCard` hand fans, 3D tumbling `TactileDie`, `AnimatePresence` phase transitions (`PhaseStage`), pulsing 5-second `CountdownPill`, turn spotlight avatar rings, per-game Lobby Match Format pickers (`3/5/7/10 Rounds` / `Target Score` vs `Best of 1/3` for board games), animated **Round Recap & Live Standings** between rounds, and 3-way Podium Replay (**Play Again**, **Change Round Count**, **Switch Game**).

### Phase 6 (Final Catalog Completion — 24 / 24 Playable!)
- **Jinxo** — 4×4 bilingual coordinate grid (`A1–D4`) with isolated Clue-Giver target peeks and simultaneous team matching vs. rival interception (**JINX!**).
- **Deception: Case File** — 36 Method cards, 36 Key Evidence cards, and 8 bilingual Forensic Scene Tiles; silent Forensic Scientist places 6 clue markers (with 2 Scene Tile swaps) while Investigators spend 1 Golden Badge each to expose the Culprit's exact secret pair.
- **Clocktower Grimoire** — Automated Gothic Village Grimoire supporting 6–15 players online and locally with 11 distinct roles (*Bellringer, Watchman, Oracle, Undertaker, Monk, Ravenkeeper, Slayer, Mayor, Nightmare, Poisoner, Cultist*), private night memos, Poisoner interference, daytime Slayer shots, Town Square nominations, and **Ghost Votes**.

Plus `src/games/_template.tsx` ready whenever you want to add even more custom games!

---

## Architecture Highlights

### Dual-Mode Session Engine (`GameSessionProvider` & `useGameSession`)
Every game is written **once** as a pure split-state reducer (`src/games/<id>/engine.ts`) returning `{ publicState, privateStates, serverSecrets }` plus a lazy-loaded UI component (`src/games/<id>/game.tsx`):
- **`LocalDeviceAdapter` (`src/lib/session/local-adapter.ts`)** — Executes game logic directly in the browser with `localStorage` roster persistence, multi-round `MatchSeriesState`, Pass-the-Device `PrivacyShield`, and automatic bot pacing.
- **`OnlineSupabaseAdapter` (`src/lib/session/online-adapter.ts`)** — Uses `@supabase/ssr` Anonymous Auth, authoritative Next.js API routes (`/api/online/*`), Realtime Broadcast (`state_sync`, `anim_cue`, & ~40ms `live_stroke`), Realtime Presence connection dots, and automatic Postgres host handoff (`claim_host_if_vacant`).

### Anti-Cheat Security (Supabase RLS & Server-Only Leaderboard Payouts)
- `public_game_state` holds only public board data readable by room members.
- `private_player_states` enforces strict Row-Level Security (`auth.uid() = user_id`), so no online player can query or inspect another player's secret role, word, Merlin vision, or Spymaster keycard in browser DevTools.
- `game_server_secrets` has RLS enabled with **zero** client policies; only server-side Next.js routes verify secret word guesses, quest ballots, overall wagers, and card reveals.
- **Username & Password Accounts (Zero Email / No Google):** Players can register with just a unique Username (3–20 characters) + Password (6+ characters) + custom SVG avatar & color, or play immediately as a temporary guest via Anonymous Auth.
- **Online-Only Competitive Leaderboard:** `player_stats` and `online_match_records` enforce **zero client INSERT/UPDATE/DELETE** policies. Trophies (+25 1st, +10 2nd in 3+, +4 3rd in 5+, -10 last, scaled by lobby size) are credited exclusively server-side through the `service_role`-locked Postgres `record_online_match_results` RPC when an official online room with at least 2 human players finishes. Local Pass-and-Play and solo-bot matches never affect rankings.

### Mobile Ergonomics & Low-Spec Performance
- `100dvh` viewport shells prevent mobile browser bars from clipping boards or controls.
- 44×44px minimum thumb targets, `touch-action: none` on canvases/boards, and `Math.min(devicePixelRatio, 2)` canvas clamping (`1` in Lite Mode).
- Strictly vector/SVG iconography (`AvatarSvg`, `lucide-react`, custom geometric game pieces) with zero Unicode emojis.
- Code splitting via `next/dynamic` inside `src/games/registry.ts`.
- Smart Lite Mode respecting `prefers-reduced-motion`, low-memory/low-core detection, and manual settings toggle.
- Lightweight procedural Web Audio API sound effects with mute toggle.

---

## Local Development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open `http://localhost:3000`. **Local Pass & Play mode works immediately without configuring Supabase.**

---

## Supabase Setup (For Online Multiplayer, Accounts & Leaderboard)

1. Create a new project on [Supabase](https://supabase.com).
2. Enable **Email** (used internally for username-only accounts) and **Anonymous Sign-Ins** (for instant guests):
   - Go to **Authentication → Providers → Anonymous Sign-Ins** and toggle it **On**.
   - Ensure **Authentication → Providers → Email** is enabled (KMates maps usernames internally to `<username>@kmates.local` with automatic confirmation via `SUPABASE_SERVICE_ROLE_KEY`, so players never see or enter an email).
3. Run the database schema:
   - Open **SQL Editor**, paste the entire contents of `supabase/schema.sql`, and click **Run**.
4. Copy your project credentials from **Settings → API** into `.env.local`:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project-id.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-public-key
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-secret-key
   ```

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` under **Project Settings → Environment Variables**.
4. Deploy!

---

## Adding More Games from the Catalog

See `src/games/_template.tsx` for a complete annotated example:
1. Create `src/games/<slug>/engine.ts` and register it in `src/games/engines.ts`.
2. Create `src/games/<slug>/game.tsx` consuming `session` from `useGameSession()`.
3. Add a `next/dynamic` entry in `src/games/registry.ts` and flip `status: "playable"` in `src/games/catalog.ts`.
