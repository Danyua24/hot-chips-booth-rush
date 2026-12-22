# Hot Chips: Booth Rush

**[Play it in the browser](https://danyua24.github.io/hot-chips-booth-rush/)** · [Watch the 2-minute video](https://youtu.be/s5JD-I-4AtQ)

Four seagulls, one fries truck, one button each. A 60-second party game for an event booth.

Everything is one HTML file. It needs no network, no account and no installation: open `dist/index.html` in a browser and press Escape for the staff menu.

## Run it

```
npm run build     # writes dist/index.html
npm test          # rules, seat fairness and a 400-round soak
npm run inspect  # WebStorm inspections without a window
npm start         # optional local server on http://localhost:8770
```

Node 20 or newer. There are no dependencies.

## How to play

| Player | Key | Also works |
|---|---|---|
| Red | A | Space, first gamepad |
| Blue | F | second gamepad |
| Green | J | third gamepad |
| Purple | L | Enter, fourth gamepad |

- Your gull sweeps across the truck. **Hold** when you are above it, **let go** to dive.
- A short hold steals one fry (5). A longer one takes the box (30). Hold on to take the whole truck (100).
- There is only one truck. If a rival lifts it first, you are too late.
- When the cook turns round, keep holding or stay away. Get caught and you lose 20 points.
- Steal while he is only peeking and the points double.
- Twice a round everything stops for the **golden chip**. First press after it appears wins 50 points, and everyone sees their reaction time in milliseconds. Pressing early puts you out.
- The last ten seconds count double.

On a touch screen each player uses their own card at the bottom.

## Built for a booth

- **No staff needed.** Attract mode, joining, the round, the scores and the reset run on their own timers. A round never waits for a button.
- **Never an empty lobby.** House gulls fill free seats, so one visitor still gets a contest. They are left out of the leaderboard.
- **Local leaderboard.** Scores are saved on the machine as soon as a round ends, one table per day. The staff menu opens it in a second window for another monitor.
- **No typing and no personal data.** Nicknames come from a fixed list. Players press their button for another one.
- **Hard to break.** Held or stuck buttons release themselves, a full or blocked browser store cannot stop the game, and an unexpected error returns to attract mode.
- **Staff menu (Escape):** full screen, second screen, 45, 60 or 90 second rounds, sound, CSV export, clear today's scores.

## What the reaction number means

The clock starts when the frame with the chip has been drawn and stops at the browser's own timestamp for the key press. Display and keyboard delay are included, so compare players on the same machine, not with other sites. Presses faster than 90 ms count as guesses.

## Code

| File | Job |
|---|---|
| `src/rush.js` | All rules. No DOM, deterministic, runs in Node |
| `src/board.js` | Local leaderboard and nicknames |
| `src/scene.js` | Wide-screen drawing |
| `src/art.js`, `src/audio.js` | Hand-coded drawings and synthesized sound |
| `src/app.js` | Screens, input, staff menu |
| `test/rush.test.cjs` | Tests |
| `tools/inspect.cjs` | Runs WebStorm inspections from the command line |
| `video/` | Renders the demo video frame by frame with scripted players |
| `.idea/` | WebStorm project, inspection profile, run configurations |

## Origin

Booth Rush grew out of [Hot Chips](https://github.com/Danyua24/hot-chips), a portrait game for one phone. The truck, gull, cook and sound come from there. The shared-truck rules, simultaneous play, golden chip, house gulls, leaderboard, booth loop and wide-screen view are new.

No image, video, music or font files are used. By Danylo Pshenychnyi. The code was written with Claude Code and checked and cleaned up with JetBrains WebStorm: see [AI_SHOWCASE.md](AI_SHOWCASE.md). MIT license.
