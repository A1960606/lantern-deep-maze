[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/A1960606/lantern-deep-maze/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/A1960606/lantern-deep-maze/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Lantern Deep

Carry a lantern through a dark stone maze. Find three ember keys tucked into dead ends, then cross the glowing violet gate. The survey map records every passage you enter and marks the exit after your first key.

## Play locally

Run `node serve.ts` with Node.js 22 or newer, then open [localhost:8080](http://localhost:8080). Select **Start expedition** or press **Enter**. The game uses static files, Canvas 2D, and synthesized Web Audio. It needs no build step or internet connection.

| Control | Action |
| --- | --- |
| WASD or arrow keys | Move |
| Click nearby floor | Walk there along the maze; keyboard movement cancels the route |
| Shift | Sprint while stamina lasts |
| P or Esc | Pause or resume |
| R | Begin a new run with the same seed |
| M | Mute or unmute |
| Enter | Start, resume, or descend from the current screen |

Shadow wisps patrol the halls and give chase through nearby passages. A hit costs one of your three hearts and knocks you back, with a brief window of invulnerability. Stamina recovers when you release sprint. Clearing a depth restores your health and stamina and opens the next maze. Mazes grow from 21 × 21 to 49 × 49 tiles, and the expedition continues at that size.

Each ember key earns 250 points. Clearing a depth awards five points per second remaining on its time-bonus allowance, which grows with the maze. You can finish a depth after the bonus runs out. Scores carry between depths. The game saves your highest score and fastest clear for each depth in local storage.

## Seeds and screenshot scenes

Append `?seed=1` to replay the same maze sequence. The game chooses a random seed when you omit one.

| Scene | Query |
| --- | --- |
| Title and maze | `?shot=start&seed=1` |
| Mid-expedition with a nearby wisp | `?shot=play&seed=1` |
| Depth cleared with results | `?shot=end&seed=1` |

Screenshot scenes render fixed frames and leave your records untouched.
