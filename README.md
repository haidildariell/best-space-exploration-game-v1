# Starlight Cartographer

A space exploration game: pilot the survey ship **SS Lumen** across the procedurally generated Velmar Expanse, scan planets and anomalies, gather resources, manage your fuel, and complete the atlas of all 7 star systems.

[![Starlight Cartographer](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/haidildariell/best-space-exploration-game-v1/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/haidildariell/best-space-exploration-game-v1/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Bounty: https://make.fun/bounty/best-space-exploration-game-20261204-1200

## How to play

- **Objective:** chart all 7 star systems — scan every planet and anomaly until the atlas hits 100%. Then the mission is won.
- **Fly:** WASD or arrow keys to thrust. Click anywhere to set a course and let the autopilot steer there.
- **Scan:** fly close to a planet or anomaly and press **E**. Scanned planets yield cargo and credits; anomalies pay bonus credits and are logged with their faction marker.
- **Fuel:** thrusting burns fuel. Running dry means a Guild tug rescues you — the run ends. Refuel for free by docking at the Guild Anchorage station (green circle near the start).
- **Sell:** docking at the station also sells your cargo for credits.
- **Hazards:** asteroid fields (red dashed circles) leak fuel while you drift through them.
- **Restart:** press **R** any time to relaunch a fresh survey. **M** toggles sound.

## Features

- Procedural star map (seeded RNG): 7 named systems, 14+ planets with distinct palettes and rings, anomalies, asteroid fields, nebulae and a 3-layer parallax starfield.
- Full HUD: fuel, cargo, credits, atlas %, coordinates, objective — plus a live discovery log and a sector minimap.
- Procedural canvas art only — no image assets, no network requests.
- Synthesized WebAudio sound effects (scan chime, pickup blip, dock tone, win fanfare) — no audio files.

## Run locally

Serve the `game/` folder with any static server and open `index.html`, e.g. `python3 -m http.server` inside `game/`.

## License

MIT — see LICENSE.
