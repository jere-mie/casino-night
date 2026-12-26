# Casino Night

A local party dealer for physical chips and fictional prizes. No accounts, wagers, financial transactions, servers or API keys. One browser hosts the table. The scoreboard is an optional manual ledger.

## Development

Use Node.js 24 and npm.

```sh
npm ci
npm run dev
```

Open [the Vite project path](http://localhost:5173/casino-night/). For the offline-enabled build run the following.

```sh
npm run check
npm run lint
npm test
npm run build
npm run preview
```

Open [the production preview](http://localhost:4173/casino-night/). Use localhost or HTTPS for the service worker and wake lock. Development mode does not register the worker.

For the browser suite, build first, then run the following. Playwright starts or reuses the production preview and writes screenshots under `test-results/`.

```sh
npx playwright install chromium
npm run e2e
```

## GitHub Pages

1. Put these files at the root of the GitHub repository `casino-night`.
2. Under **Settings → Pages → Build and deployment**, select **GitHub Actions**.
3. Push to `main` or run **Publish Casino Night** in Actions. The workflow uses npm ci, ESLint, Node tests, TypeScript and Vite, then deploys `dist/`.
4. Open [the configured project URL](https://jere-mie.github.io/casino-night/) after a successful deploy. For another owner substitute their GitHub username.

Local builds use `/casino-night/` as their base. The Pages workflow sets `PAGES_BASE=./` so assets and the offline worker also load at [casino.zxcv.fyi](https://casino.zxcv.fyi/). Routes such as `#/roulette` work without server redirects. The production build generates a scoped service worker from the output files and a content hash. Visit online once and allow installation to finish before going offline. The worker caches every game, including unopened games. Close all project tabs and reopen to activate an installed update. Preferences and game data survive cache changes.

## Hosting a night

Use the spade logo to return home. Set sound, animation speed, countdown and screen preferences in Settings. Race starts use a three-second countdown when the global timer is off. Browser support and device policies determine fullscreen, speech voices and wake lock availability. Audio begins after interaction. Ambience and speech start off.

| Key | Action |
| --- | --- |
| Space | Play or advance the current game |
| M | Toggle sound |
| F | Toggle fullscreen |
| Esc | Close a dialog or leave fullscreen |
| H | Open the lobby |
| R | Confirm a restart and clear the current game's history |

TV mode enlarges play and fades secondary controls after inactivity. Move the pointer, touch the screen or press a key to restore them. For scores, add players with starting balances, choose an adjustment and use plus or minus. Reset restores starting balances. No game changes a balance.

- **Roulette** uses the European or American pocket sequence. The rotor turns silently between rounds, carrying the ball in the highlighted winning pocket. Reduced motion pauses the idle rotation. Green has no parity, dozen, column or range. Statistics summarize recent history and do not affect spins.
- **Horse Racing** draws a weighted finishing order without replacement. Displayed chances use each weight divided by the sum. Decimal returns use the reciprocal, rounded for display.
- **Dice Table** uses six-sided dice. Craps tracks the pass line point until resolved or the game is left. Custom Dice counts hits at a chosen threshold.
- **Plinko** integrates gravity and reflections at 180 steps per simulated second. The drop point and randomized launch affect the distribution. Presets change slot labels only. Multiple balls travel independently.
- **Baccarat**, **Dragon Tiger** and **Casino War** use a freshly shuffled eight-deck shoe per deal. In Casino War a tie offers surrender or a second reveal with three burn cards.
- **Blackjack** lets the group play one hand, or deal physical hands from a separate deck and reveal the virtual dealer after everyone stands. Aces count as 1 or 11. The dealer stands on soft 17. Shared play supports hit, stand and first-action double.
- **Higher or Lower** uses a single shuffled deck per run. Aces are high. Ties preserve the streak. Call the next rank or bank the streak before a miss.
- **Keno** draws 20 balls from 80 without replacement. Use Quick pick, select up to ten numbers on the screen or print tickets. **Bingo** uses 75 balls, a free centre, manual or automatic calls and four printable cards per sheet. Check wins against the called numbers.
- **The Money Drop** is a five-round chip survival game. Spread 100 chips over at most three of four doors. One uniformly selected door opens per round. Only the remaining chips carry forward.
- **Cherry Club** and **Emerald Vault** start in Classic with one centre line and five fixed lines respectively. Choose Lines to play 1–9 or 1–50 paths. In Ways, matching symbols on consecutive reels from the left pay in any row. Cherry Club has 27 ways. Emerald Vault offers 243, 1,024 or 3,125 ways with wild crowns. The paytable, charge per spin and active paths reflect the selected settings. Each reel stops independently. Highlighted symbols, the win breakdown and history show chip returns.
- Optional stars in Lines and Ways pay anywhere. Three, four or five stars award 5, 8 or 12 free spins with doubled returns. Free spins cannot retrigger the bonus. Finish the bonus to change the stake or game mode, or confirm a restart to discard it. The reel strips and scoring rules live in `src/slots.ts` and `src/party.ts`.
- **Prize Wheel** uses 1–32 segments with integer weights of 1–999. Save a copy before elimination. Confirm removal after a spin to advance. The last remaining entry wins elimination. Equal mode gives every entry one ticket. Exported JSON has this form.

```json
{"equal":false,"items":[{"name":"Choose dessert","color":"#981f32","weight":2},{"name":"Pick a song","color":"#17624b","weight":1}]}
```

Each game saves its own timing. Change spin, roll, reveal, race or draw durations, adjust the interval per card, or change Plinko playback speed. Global speed and reduced motion apply across games.

Settings, scores, wheel configurations and bounded histories use browser localStorage with the `cn:` prefix. Clearing browser site data removes them. Use Settings to clear only Casino Night data. A round interrupted by navigation is not recorded.

## Code and assets

React, TypeScript, Vite and Tailwind CSS. The lobby catalog is in `src/data.ts`, hash routing and lazy imports in `src/main.tsx`, and game components in `src/games/`. Shared timing and controls live in `src/shared.tsx`. Random choices use Web Crypto with rejection sampling in `src/logic.ts`. Plinko paths are calculated in `src/plinko.ts` before playback.

The 15 lobby WebP images were generated for this project using OpenAI image generation. The spade mark, felt texture and game graphics are project-created SVG and CSS. Effects and ambience are synthesized locally with Web Audio in `src/audio.ts`. Speech uses the browser's available voices. No third-party recordings or music are included.

DM Sans and Cormorant Garamond are locally bundled via Fontsource under the SIL Open Font License. Lucide icons use the ISC and MIT terms in the bundled notice. License texts for fonts, icons, React, React DOM, Scheduler and Tailwind are in [public/licenses](public/licenses/).
