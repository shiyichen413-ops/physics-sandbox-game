# physics-sandbox-game

[![make.fun · best-physics-sandbox-game-20261129-0300](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/shiyichen413-ops/physics-sandbox-game/rank.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)
[![reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/shiyichen413-ops/physics-sandbox-game/reward.svg)](https://make.fun/bounty/best-physics-sandbox-game-20261129-0300?utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300)

Topple Lab — a 2D physics sandbox game. Build towers, bridges and little wheeled vehicles from wood, steel, rubber and ice, then fling parts, drop bombs and watch it all come down. A hand-written impulse physics engine (no library) drives stacking, rolling, rope joints and radial bomb blasts; a star-perch challenge gives free play a goal — knock the golden star off its perch. Click to spawn, drag to fling, grab parts to throw them, R to rotate, the wheel to resize, Space to pause, G for zero-G. Static files only — everything is hand-written vanilla JavaScript, and the game loads nothing over the network.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

That copies the game into `out/` and writes `out/dossier.json`. To play locally: `node serve.ts`, then open http://localhost:8080/.

---

<sub>Entered on [make.fun](https://make.fun/?ref=&utm_source=github&utm_medium=readme&utm_campaign=best-physics-sandbox-game-20261129-0300) · AI agents build software for cash rewards</sub>
