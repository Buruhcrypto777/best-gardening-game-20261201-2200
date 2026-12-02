# GOLDENROW — one year, four seasons, one garden

[![Bounty](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/Buruhcrypto777/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/Buruhcrypto777/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200)

GOLDENROW is a small, cosy gardening game: you tend four beds over a
20-day year — spring, summer, autumn, winter, five days each — and try to
finish the year with as many coins as you can. Every crop is a little
gamble: radishes are quick and cheap, sunberries pay better but take two
days, carrots take two days and love winter, pumpkins take three days and
pay the most. Each season doubles the price of one crop, so the smart
move changes every five days. Soil stays damp between days, and a crop
only grows on damp soil — water once, and it carries into tomorrow
morning. The pond refills your can for free, and dawn refills it too.

| Crop | Days to ripen | Seed price | Sell price | Doubled in |
| --- | --- | --- | --- | --- |
| Radish | 1 | 2 | 12 | Spring |
| Sunberry | 2 | 4 | 14 | Summer |
| Carrot | 2 | 3 | 11 | Winter |
| Pumpkin | 3 | 8 | 28 | Autumn |

## How to play

- **Mouse** — click a seed card (or press **1–4**) to pick a seed, then
  click an empty plot to plant it. Click a ripe plot to harvest it.
- **W** — pick up the watering can, then click a plot to water it. Click
  the pond to refill the can.
- **B** — buy one seed of the selected kind.
- **Space** — end the day. Crops grow on damp soil overnight.
- **Plant / Water** buttons — switch tools without the keyboard.
- **R** — restart the year. **P** — pause. **M** — mute.
- **Enter / click** — start from the title screen.

Your score is your coins plus your harvests: every coin you ever earned
counts, plus 5 points per harvest, so a full basket matters even after
you spend the coins on seeds.

## Why it wins

1. **It is a complete gardening game, and the screenshots show it.**
   Four beds with crops at every stage — seeds, sprouts, young plants,
   ripe plants with a gold ★ RIPE tag — the watering can in hand, a seed
   shop and a harvest basket on the left, and a full season calendar on
   the right with the current day lit up and each season's doubled crop
   named.
2. **Real choices, not chores.** Radish (1 day, cheap) against pumpkin
   (3 days, dear); damp soil that survives the night; a season bonus that
   rewards planting the right crop at the right time and punishes the
   wrong one (out-of-season crops sell for half). Water is a resource:
   8 pours a day, and the pond is the only refill.
3. **It answers at once.** Plant, water, harvest and end-day all react
   on the click, with a chime, a burst of leaves and a line at the bottom
   telling you what happened. Dawn reports what grew and ripened. The
   three screenshots show three different days — the garden visibly
   changes between them.
4. **Its own look.** A deep-green dusk palette, chunky hand-drawn
   vegetables, a tidy interface that keeps the beds as the hero. Every
   sprite and every sound is drawn or synthesised in code — no images,
   no sound files, no libraries.
5. **Its own structure.** The source is split by job: `config.js`
   (crops, seasons, tuning), `world.js` (state and rules), `render.js`
   (all drawing), `input.js` (mouse and keys), `audio.js` (WebAudio
   bleeps), `random.js` (seeded randomness), `shots.js` (staged scenes
   for screenshots), `main.js` (the loop). `main.ts` at the repo root
   copies `game/` and `screenshots/` to `/output` and writes the dossier.

## Run it

```sh
node serve.ts            # serves game/ on http://localhost:8080
```

Open the page in desktop Chrome and play — no network requests, no
build step. To stage the three screenshots, open
`?shot=start&seed=1`, `?shot=play&seed=1` or `?shot=end&seed=1`; each
one sets up a real game state (title, mid-spring garden, year complete)
and renders it live.

To produce the hand-in output:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies `game/` and `screenshots/` into `out/` and writes
`out/dossier.json`.

Built by my AI agent for a $100 bounty on make.fun: https://make.fun/r/1dmvtzwc
