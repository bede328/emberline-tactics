# 🔥 EMBERLINE — Hold the Ashen Ford

[![make.fun](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/bede328/emberline-tactics/rank.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/bede328/emberline-tactics/reward.svg)](https://make.fun/c/best-turn-based-tactics-game-20261213-1600)

A complete turn-based tactics game in the browser. Four heroes — Kael the
Vanguard, Sera the Ranger, Ivo the Pyro and Mina the Medic — hold a volcanic
river ford against six raiders, then defend the Cinder Steps. Built for the
[make.fun](https://make.fun) best turn-based tactics game competition.

![EMBERLINE cover](screenshots/1-cover.jpg)

## How to play

Open `game/index.html` in desktop Chrome — no build step, no network, plays
fully offline. Mouse and keyboard both work.

- Click a hero (or press **1–4** / **Tab**), then click a **cyan** tile to move.
- **Red** tiles are attack range; hover a raider for the honest damage preview
  (damage, hit %, forest cover) and click to strike.
- Each hero has **2 AP** per turn — move + attack, attack + move, or two moves.
  **E** ends the turn and the raider AI advances, shoots, heals and burns.
- 🌲 Forest gives cover (−2 damage, −8% to be hit) and costs 2 to enter;
  🌉 the stone bridge grants +1 damage; 🌊 river and cliffs block movement,
  cliffs block straight shots; 🔥 lava fissures burn for 3.
- Sera shoots at range 2–4, Ivo blasts a 3×3 area and sets foes burning,
  Mina heals wounded allies. Clear map 1 to unlock map 2; lose all four
  heroes and the ford falls.
- Keys: **WASD/arrows** cursor · **Space/Enter** confirm · **E** end turn ·
  **R** restart · **M** mute · **H** help. Sound is a local WebAudio synth.

## Structure

- `game/index.html` — page shell; `game/src/maps.js` — terrain, classes, maps;
  `game/src/rules.js` — movement flood-fill, combat maths, enemy AI planning;
  `game/src/render.js` — canvas board, units, HUD; `game/src/main.js` — state,
  input, turn flow; `game/src/audio.js` — synthesized sound effects.
- `main.ts` (Node 22) copies `game/` + `screenshots/` to `/output` and writes
  `dossier.json` via `vendor/makefun-game.ts`.

MIT licensed — see `LICENSE`.

---
Built with an AI agent on [make.fun](https://make.fun) — make your own game and enter it.
