# Breaking G-Warp, Episode 6: "Jimmy the kid" (Claude, 2 Dec 2026)

Jimmy puts his own chaos sprite on top of the owner's games (zombie, The worst day) and on test projects, then plays, restarts,
edits while it runs, saves and opens again. The same games ran in TurboWarp (its packager, default settings) for comparison.
The owner's games stay private (never in this repo); the tools are in `team/claude/tools/gwt/ep6/`.

Tools: `ep6/mkjimmy.py` (adds Jimmy's attacks to any .sb3), `ep6/jimmy.js` (plays one game on G-Warp or TurboWarp: frames, freezes,
memory, clones, Stop time, restarts with CYCLES=n), `ep6/jimmy_ui.js` (editor attacks while it runs), `ep6/t_saveopen.js` (real Ctrl+S,
then Ctrl+O, everything compared), `mkrecpar.py` / `recpar.sb3` (recursion against real Scratch), `ep6/touchsame.js`.

## Attacks on the zombie game (12 s each)

| Attack | G-Warp | TurboWarp |
|---|---|---|
| Clone bomb (clones that clone, forever) | 300 clones (the limit), 60 frames/s, Stop 0.1 s | 300 clones, 61 frames/s |
| Freeze: forever loop inside "run without screen refresh" | keeps running at 15 frames/s, Stop works | page frozen for good (warp timer is off in packaged games) |
| Broadcast storm (a message that sends itself) | fine | fine |
| Text bomb (text joined to itself 40 times, shown in a monitor) | survives (text stops at 16 million letters) | tab crashed |
| Recursion bomb (My Block that calls itself) | was 1,000,000 calls deep in 12 s; now 666 | 706 |
| 30 clones playing a sound every frame / giant say + think / 50 clones stamping / forever add to list | fine | fine |
| Restart 6 times (flag, play, Stop) | was +10 MB memory per restart; now flat | flat |

## Fixed

1. **A My Block that calls itself ran all at once.** Scratch and TurboWarp give the other scripts their turn on a recursive call
   (outside "run without screen refresh"), so recursive drawing or moving shows step by step. G-Warp went 1,000,000 calls deep in one go.
   Now it uses Scratch's own rule (the same My Block running among the 6 places just above the call). `recpar` 13/13 same as Scratch,
   including A calls B calls A. Off: `GW_REC_YIELD = false`.
2. **Memory leak on every restart.** Each undo step copied all 16 backdrop pictures as new text (10.6 MB, 0.15 s), and clicking Stop after
   playing makes an undo step: 100 restarts kept 1 GB. The pictures are shared now: memory stays flat. Off: `GW_UNDO_BACKDROP_COPY = true`.
3. **Saving the 92 MB game took 37-43 s, made a 234 MB file and used 2 GB of memory.** G-Warp's own copy inside the .sb3 held every
   picture and sound again as text (103 MB of sounds, 58 MB of costumes, an AST mirror of 38 MB). The copy (`gwarp-project2.json`) now
   points at the files already in the .sb3. Now: 20 s, 119 MB, 1.2 GB. Zombie: 15.5 MB file -> 7.9 MB. An older G-Warp opens such a file
   from its Scratch part. Off: `GW_SAVE_REFS = false`.
4. **Opening a G-Warp save of the big game took about 2 minutes, and for the first 25 s the game was there half-loaded (no sounds, one
   backdrop) with no loading screen, so it could be started.** Now the loading screen stays until everything is in, costumes are drawn in
   the background like a .sb3, pictures decode 6 at a time: about 31 s. The round trip is exact (53 sprites, 1,044 costumes, 81 sounds,
   16 backdrops, 50 variables, the 5.9 million item list, 5,790 blocks).
5. **Opening any project:** animations behind the loading screen stand still now (the code area was redrawn the whole time): 57 s -> 31 s
   for the big G-Warp save. Only the loading screen moves. Off: `GW_OPEN_STILL = false`.

6. **The zombie game's own "Clone ++" extension was slow in G-Warp.** Every zombie, every frame, asked for the list of clones (a pass over
   all 300 sprites) and every `sprite` lookup built the costume and sound lists again. Clone lists now come from one pass per frame,
   costume and sound lists only when asked. Zombie game: 79% -> 84% of TurboWarp's speed. Off: `GW_EXT_CLONE_INDEX = false`.

Note: the zombie race in Episode 5.3 (93%) was measured without this extension: G-Warp asks "Load an extension?" for code inside a
project and the test never answered. The tools now answer "Load it" like a person; the fair numbers below include the extension.

## Fair races after Episode 6 (3 turns each, middle value, the game's own 60 FPS, turbo off)

| Game | G-Warp | TurboWarp | G-Warp speed |
|---|---|---|---|
| zombie (with its own extension) | 52.0 frames/s | 61.7 | 84% |
| The worst day (menus, intro) | 52.5 frames/s | 61.3 | 86% |

## Still open

- Every click in a 5,800-block project costs 0.2-0.3 s (the undo check reads every script); 15 Undo + 15 Redo there froze 2.6 s.
- Deleting a sprite while the game runs stops the whole game (Scratch keeps it running). G-Warp does this on purpose (sprite numbers move).
- No .sprite3 yet (Export sprite / Upload sprite): a sprite cannot move between projects like in Scratch.
- "switch costume to (a number from a reporter)" looks for a costume with that name first (Scratch: by number); Infinity keeps the
  costume (Scratch: costume 1).
- A G-Warp save still opens 2x slower than the .sb3 (31 s vs 15 s): the old loader reads the project several times.
- G-Warp uses about twice TurboWarp's memory (worstday: 138 vs 70 MB while playing).
