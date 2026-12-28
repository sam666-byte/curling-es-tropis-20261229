# Curling Es Tropis 🥌🌴

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/sam666-byte/curling-es-tropis-20261229/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/sam666-byte/curling-es-tropis-20261229/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

Entered in make.fun's best curling game bounty:
https://make.fun/bounty/best-curling-game-20261228-2125

A complete curling match on a tropical rink: **MERAH CABAI** (you) against
**KUNING KUNYIT**, led by the AI skip Kapten Kunyit. Four ends, six stones
per team per end, alternating throws, real end scoring (only the team
holding shot stone counts, one point per stone closer than the opponent's
best), hammer to the team that did not score, hog-line and back-line
removals, guards, freezes and take-outs.

## How to play

- **Mouse / arrow keys** aim, **hold SPACE** (or mouse) to charge the
  weight, **release** to throw. The dotted guide predicts line and curl.
- **Q / E** set the curl (in-turn / out-turn spin) before the throw.
- While your stone slides, **hold S / SPACE / mouse to SWEEP**: the two
  sweepers polish the ice ahead of the stone, friction drops, the stone
  runs far and its curl straightens — let go to let it curl.
- **M** mutes, **R** restarts. Sounds (stone rumble, granite clack, brush
  swish, scoring chime) are synthesized with WebAudio; no assets, no
  network, no libraries — plain canvas and ES modules under `game/`.

Kapten Kunyit reads the house: she draws to the button, guards her shot
stone, freezes against yours, and peels your shot stone out with
take-out weight.

Open `game/index.html` in a browser to play. Add `?demo=1&t=1` … `&t=4`
for the staged screenshot scenes.

## Screenshots

![Sweeping the red stone into the house](screenshots/1-action.jpg)
![Aiming a freeze with the curl guide](screenshots/2-aim.jpg)
![End scoring, counting stones glowing](screenshots/3-end.jpg)
![Title screen](screenshots/4-title.jpg)

## Layout

- `game/src/rink.js` — sheet geometry, teams, scoring rules
- `game/src/physics.js` — friction, curl, sweeping, collisions, path prediction
- `game/src/rival.js` — the AI skip's shot choice
- `game/src/render-sheet.js` / `render-stones.js` / `render-hud.js` — drawing
- `game/src/play.js` — game loop, input, demo scenes
- `main.ts` — copies `game/` + `screenshots/` to the output and writes
  `dossier.json` via `buildDossier` from `vendor/makefun-game.ts`
