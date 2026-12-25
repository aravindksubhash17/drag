# Midnight Shift

[Play online](https://midnight-shift-402.aravindksubhash.chatgpt.site/race) · [Race a friend](https://midnight-shift-402.aravindksubhash.chatgpt.site/race#friends)

Quarter-mile drag racing with four cars, four tracks, a career, garage upgrades, daily challenges, ghost runs and a shared leaderboard.

Tap or press **Space** to launch on green. Shift when the RPM marker enters the green band. For a live race, pick **Race a friend**, choose your car and track, then share the room link. The countdown begins when both drivers press **Ready**. Each room has two seats and uses stock cars.

## Run locally

Use Node.js 22.13 or newer and npm. From the repository root, install the locked dependencies and build the worker.

```sh
npm run install:ci
npm run build
```

For a fresh checkout, apply the two migrations once in order. These commands use local Cloudflare D1 storage. They leave the online database untouched.

```sh
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0000_tranquil_human_fly.sql
node --import ./scripts/sites-env.mjs ./node_modules/wrangler/bin/wrangler.js d1 execute DB --local --config dist/server/wrangler.json --persist-to .wrangler/state --file drizzle/0001_stormy_iron_lad.sql
npm start -- --port 8834
```

Open [the local game](http://127.0.0.1:8834/). To test a private race locally, open the invitation in a second browser or a private window on the same computer. For friends on other devices, use the online game.

## Project files

- `game/` contains the editable HTML, styles, race physics, rendering, multiplayer client and assets.
- `npm run pack:game` rebuilds `public/race.html` and the shared server simulation in `lib/sim.mjs`. It also runs automatically before `npm run build`. Open the generated HTML directly for offline solo play.
- `app/api/duel/` manages seats, synchronized starts, driver inputs, results and rematches.
- `app/api/rank/` replays submitted runs and saves each driver's best time per track.
- `db/` and `drizzle/` define the database schema and migrations. The repository contains no live player records.

## Browser checks

The optional checks use Playwright and an installed copy of Chrome. With the local server running, open a second terminal in the repository and run the following commands.

```sh
npm install --no-save --package-lock=false playwright
node test/campaign.cjs
node test/dueltest.cjs
```

The multiplayer check opens two browsers, exchanges an invite and compares both results. It also checks the two-seat limit, reconnection and a rematch. Screenshots go to `test-output/`.
