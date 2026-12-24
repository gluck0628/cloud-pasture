# Cloud Pasture 云层牧场

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/gluck0628/cloud-pasture/rank.svg)](https://make.fun)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/gluck0628/cloud-pasture/reward.svg)](https://make.fun)

An open-world herding game above a sea of clouds. You are a little shepherd
with a red scarf and a glowing staff, tending **12 cloud sheep** across
**six floating landmark islands** — Home Pasture, Rainbow Meadow, Cloud
Falls, Windmill Hills, Star-Sand Shore and Aurora Peak — joined by cloud
bridges over an endless cloud sea.

## Play

Open `game/index.html` in a desktop browser (works offline, no network), or
run `node serve.ts` and visit http://localhost:8080.

- **WASD / arrows** — walk the cloud tops (mouse click sets a waypoint)
- **SPACE (hold)** — glide on your cloak-wing between islands
- **F** — call the flock: sheep follow your staff light
- **E** — board / land the airship moored NE of Home Pasture
- **1–4** — jump to scenic moments (noon grazing, golden bridge,
  storm warning, aurora night)

## The loop

Lead the flock to Rainbow Meadow and watch their wool drink the rainbow
(5 colours to collect), gather star-sand on the south-east shore, then race
every sheep home into the pen when the storm warning sounds — the score is
how many were safe. Ride the airship to Aurora Peak for aurora shards, and
come home after dark for the lantern festival under the aurora. A full day
runs dawn → noon → golden hour → aurora night in about three minutes, with
wind, storm and post-storm rainbow weather.

Every frame shows the whole world at a glance: circular **cloud map**
(bottom right), red-scarfed **shepherd**, golden dashed **quest route** with
a light pillar, six named **landmarks**, and the current **quest** panel.

## Tech

Single-file Canvas 2D (`game/index.html`), fully procedural art — no assets,
no libraries, no network requests, deterministic seed so the world is the
same every visit. `main.ts` (Node 22, standard library only) packages
`game/` + `screenshots/` and writes the make.fun dossier via the vendored
`vendor/makefun-game.ts` (unmodified from the official kit).

MIT licensed. Built for make.fun "Make the best open world game"
(2026-12-24 → 12-27).
