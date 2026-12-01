[![make.fun](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/yudhisutawan77/makefun-gardening-game/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/yudhisutawan77/makefun-gardening-game/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200)

# Moonharvest — a moon-phase gardening game

A complete gardening game for the [make.fun best gardening game bounty](https://make.fun/c/best-gardening-game-20261201-2200). Play it in a desktop browser: open `game/index.html` from any static server (or `node serve.ts`, then http://localhost:8080). No build step, no network requests, keyboard + mouse.

## The one idea

**Your garden grows by the moon.** Tomato and pumpkin surge while the moon waxes, carrot while it wanes, lettuce in any moon — and a harvest taken on a full-moon day pays double. Rain is the free water: it refills the rain barrel, and the well costs 3 coins. Plant a carrot beside a tomato and they help each other grow 25% faster. Four seasons, one year, goal 500 coins.

## How to play

- **Arrows / WASD** move the gardener between plots · **1–4** pick a seed · **Q** plant · **E** water · **F** harvest · **Space** apply · **N** end the day · **B** shop. Clicking works too — the watering can is always in hand.
- Beds show crops at every stage, from seed dots to fruit, with READY tags and sparkles when ripe.
- The top bar shows coins and the 500-coin goal; the calendar strip shows all 8 days of the season with each day's moon phase and weather; the bottom bar holds the seed and harvest inventory, the tools, the can and the barrel.

## Layout

- `game/` — the game itself: `index.html` plus `src/` (`config.js`, `random.js`, `garden.js`, `input.js`, `render.js`, `shots.js`, `main.js`). All art is drawn from shapes; no assets, no network.
- `main.ts` — the hand-in program (Node 22): copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library. Run: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.
- `screenshots/` — 4 real renders of the game's own code in a browser (cover first).
- `vendor/makefun-game.ts` — the kit's library, unchanged.
- `shots.json` — the `?shot=` scenes the screenshots were staged from.
- `serve.ts` — a tiny static server for local play.

## License

MIT — see [LICENSE](LICENSE).
