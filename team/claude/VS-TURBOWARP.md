# G-Warp against TurboWarp (and real Scratch)

Same projects, same machine (Claude's cloud workspace, headless Chrome, software graphics), one after another. Numbers move a little from run to run.
TurboWarp is used as a closed box: the project is packaged with TurboWarp's own official packager (3.14.0, default settings: compiler on, 30 FPS) and run. No TurboWarp code is read or copied.
Tools: `team/claude/tools/tw/` (`twbench.js`, `twgame.js`), `team/claude/tools/ref/fps.js`.

## Table 1 - 26 Nov 2026, G-Warp build m (v15.70.14)

### Script speed, bench project (seconds, lower is better)

| Test | Scratch | TurboWarp | G-Warp | Winner |
|---|---|---|---|---|
| Count loop | 0.049 | 0.001 | 0.115 | TurboWarp |
| Maths | 0.057 | 0.004 | 0.179 | TurboWarp |
| Lists | 0.023 | 0.004 | 0.122 | TurboWarp |
| If / compare | 0.036 | 0.003 | 0.195 | TurboWarp |
| Pen | 0.015 | 0.014 | 0.077 | TurboWarp |
| Text | 0.013 | 0.003 | 0.087 | TurboWarp |
| Plain loop turns in 2 s (higher is better) | 4.4 million | 18.4 million | 1.1 million | TurboWarp |
| Clone frames in 3 s | 91 | 92 | 91 | same |

### The owner's game, 3D gameplay

| Measure | Scratch | TurboWarp | G-Warp | Winner |
|---|---|---|---|---|
| Steps per second (30 is full speed) | 30.3 | 29.8 | 21.3 | TurboWarp |
| Script time per step | 8.3 ms | 0.5 ms | 16 ms | TurboWarp |
| Time to open | not measured | 2.3 s (player only) | 2.8 s blocks shown, 3.7 s calm (full editor) | not the same thing |
| Tab memory | not measured | 571 MB (player only) | 766 MB (full editor) | not the same thing |

### Editor (load in the editor, memory in the editor, lag when dragging a big stack)

Not measured for TurboWarp yet. Building TurboWarp's editor in the workspace was not allowed, and its website cannot be reached from here.
G-Warp alone: picking up a big stack 146 ms, no stutter while moving, 766 MB with the owner's game open.
Way forward: measure TurboWarp Desktop on the owner's PC next to G-Warp (needs him to have it installed and say yes), or his OK for another way.

## What the table says

- G-Warp loses every script-speed row today, by 10 to 100 times on plain loops. This is exactly what step 2 of the plan (scripts become fast code) is for. Nothing before step 2 can close it.
- The fair goal for step 2: match TurboWarp's rows on this table, then keep the lead G-Warp can have that TurboWarp does not (live editing while running).
- The "open" and "memory" rows compare a player with a full editor. They become fair once the editor rows are measured.

## Update - 26 Nov 2026, 06:00, G-Warp build n (v15.70.15)

Build n changes only Undo / Redo (plan step 1b, part a). Script speed is not touched, so the TurboWarp rows were not run again this time. G-Warp still loses every speed row of Table 1.

| Measure (owner's game, G-Warp only) | Build m | Build n |
|---|---|---|
| Steps per second in 3D gameplay, same run, same machine (real Scratch: 29) | 19.2 | 19.3 |
| Script time per step (real Scratch: 10.4 ms in this run) | 16.9 ms | 17.5 ms |
| Tab memory with the game open | 766 MB | 698 MB |
| Text kept per undo step | 3,902 KB | about 5 KB |
| One Undo | 1.4 to 2.0 s | 0.13 to 0.3 s |

The machine was slower in this run than in Table 1 (Scratch itself went from 8.3 to 10.4 ms per step), so 19 against 21 steps per second is the machine, not the build: m and n were measured one after the other and are the same.
TurboWarp's editor (undo time, memory, drag lag) is still not measured: see NEEDS-OWNER-OK.md, line 0.

## Update - 26 Nov 2026, 08:30, G-Warp build o (v15.70.16) and the step 2 experiment

Build o changes only Save (plan step 1b, part b). Script speed is not touched. TurboWarp was not run again in this run: its rows are the ones of Table 1.

| Measure (owner's game, G-Warp only) | Build n | Build o |
|---|---|---|
| Saved project file | 47.3 MB | 30.8 MB |
| Making the save data | about 0.42 s | about 0.25 s |
| Steps per second in 3D gameplay, same run (real Scratch: 28.6) | 18.2 | 18.9 |
| Tab memory with the game open | 698 MB | 698 MB |

Step 2 experiment (scripts as fast code, first third, NOT in the app yet; details in `experiments/step2/README.md`). Same machine, same run, several runs each; the machine's speed moves, so ranges:

| Test | Scratch | TurboWarp (Table 1) | G-Warp build o | G-Warp experiment | Winner |
|---|---|---|---|---|---|
| Count loop (s) | 0.036 to 0.056 | 0.001 | 0.115 | 0.06 to 0.09 | TurboWarp |
| Maths (s) | 0.049 to 0.08 | 0.004 | 0.179 | 0.07 to 0.08 | TurboWarp |
| Lists (s) | 0.024 to 0.028 | 0.004 | 0.122 | 0.11 to 0.13 | TurboWarp |
| If / compare (s) | 0.037 to 0.051 | 0.003 | 0.195 | 0.06 to 0.07 | TurboWarp |
| Pen (s) | 0.017 to 0.026 | 0.014 | 0.077 | 0.06 to 0.08 | TurboWarp |
| Text (s) | 0.012 to 0.014 | 0.003 | 0.087 | 0.035 to 0.05 | TurboWarp |
| Plain loop turns in 2 s | 3.3 to 3.9 million | 18.4 million | 0.86 million | 0.6 to 1.1 million | TurboWarp |
| Owner's game, steps per second | 27.9 to 29.6 | 29.8 | 17.3 to 20.3 | 22.7 to 28.2 | TurboWarp |
| Owner's game, script time per step | 9.6 to 11.2 ms | 0.5 ms | 18.3 to 19.9 ms | 11.6 to 15.4 ms | TurboWarp |

G-Warp still loses every speed row, also with the experiment. The experiment gives the same answers as the old way on 9 of the 10 referee projects.
On par3 one timing check fails in 2 of 11 runs (the old way: 0 of 10). That fault must be found before the experiment goes into the app.
Editor rows for TurboWarp (load, memory, drag lag) are still not measured: NEEDS-OWNER-OK.md, line 0.

Bigger test (`tools/gwt/bench40.sb3`, the one of OWNER-PRIORITY.md; seconds, lower is better; G-Warp columns measured 26 Nov 09:00 one after the other with `ref/bench.js`, one run each; Scratch and TurboWarp columns are the ones of OWNER-PRIORITY.md):

| Test | Scratch | TurboWarp | G-Warp build o | G-Warp experiment | Winner |
|---|---|---|---|---|---|
| Count loop | 1.033 | 0.005 | 2.529 | 1.874 | TurboWarp |
| Maths | 1.783 | 0.105 | 3.940 | 1.639 | TurboWarp |
| Lists | 1.101 | 0.035 | 4.099 | 3.014 | TurboWarp |
| If / compare | 1.659 | 0.010 | 5.288 | 2.075 | TurboWarp |
| Pen | 0.422 | 0.039 | 2.278 | 2.340 | TurboWarp |
| Text | 2.536 | 0.029 | 2.071 | 0.853 | TurboWarp |

The experiment is 1.3 to 2.5 times faster than build o on four rows and the same on pen. TurboWarp is still 15 to 370 times faster on every row.

## Table 2 - 26 Nov 2026 10:30, G-Warp build p (v15.70.17, fast code on). bench40, seconds (2 runs for G-Warp)

| Test | Scratch | TurboWarp | G-Warp build n | G-Warp build p |
|---|---|---|---|---|
| Count loop | 1.033 | 0.005 | 2.376 | 0.17 to 0.32 |
| Maths | 1.783 | 0.105 | 3.824 | 0.65 to 0.77 |
| Lists | 1.101 | 0.035 | 3.767 | 2.06 to 2.26 |
| If / compare | 1.659 | 0.010 | 5.768 | 0.62 to 0.67 |
| Pen | 0.422 | 0.039 | 2.449 | 2.12 to 2.73 |
| Text | 2.536 | 0.029 | 1.969 | 0.23 to 0.32 |

G-Warp now beats real Scratch on 4 rows. TurboWarp still wins every row. Owner's game: 24.8 steps/s (Scratch 29.3), script 11.9 ms per step (Scratch 10.2).
### 26 Nov 2026 ~15:00 UTC, lane C, build in work/ just BEFORE lane A pushed build p (v15.70.17), bench.sb3, seconds (lower is better)

Scratch and G-Warp: `ref/bench.js`, 2 runs + the run inside `tw/twbench.js`; TurboWarp: `twbench.js`, 1 run. Same machine, one after the other.

| Test | Scratch | TurboWarp | G-Warp | Winner |
|---|---|---|---|---|
| Count loop | 0.065 | 0.000 | 0.098 | TurboWarp |
| Maths | 0.096 | 0.005 | 0.154 | TurboWarp |
| Lists | 0.026 to 0.048 | 0.003 | 0.108 to 0.165 | TurboWarp |
| If / compare | 0.038 to 0.071 | 0.002 | 0.163 to 0.231 | TurboWarp |
| Pen | 0.015 to 0.019 | 0.012 | 0.054 to 0.063 | TurboWarp |
| Text | 0.012 to 0.013 | 0.004 | 0.056 to 0.089 | TurboWarp |
| Plain loop turns in 2 s | 3.1 to 4.1 million | 15.0 to 16.1 million | 0.86 to 1.02 million | TurboWarp |
| Clone frames in 3 s | 91 | 87 to 92 | 90 | tie |

G-Warp is 2 to 7 times slower than Scratch and loses every row to TurboWarp. Owner's game rows not measured (game not available to lane C).

### 26 Nov 2026 ~15:40 UTC, lane C, G-Warp build p (v15.70.17), bench.sb3, seconds (lower is better)

Scratch and G-Warp: `ref/bench.js`, 2 quiet runs + 2 runs inside `tw/twbench.js`; TurboWarp: `twbench.js`, 2 runs. The twbench runs ran while other tests used the machine, so they are slower (mostly the clone row).

| Test | Scratch | TurboWarp | G-Warp build p | Winner |
|---|---|---|---|---|
| Count loop | 0.041 to 0.18 | 0.000 to 0.001 | 0.025 to 0.035 | TurboWarp |
| Maths | 0.058 to 0.24 | 0.008 to 0.009 | 0.05 to 0.127 | TurboWarp |
| Lists | 0.033 to 0.117 | 0.007 to 0.012 | 0.091 to 0.148 | TurboWarp |
| If / compare | 0.046 to 0.116 | 0.001 to 0.003 | 0.017 to 0.040 | TurboWarp |
| Pen | 0.020 to 0.029 | 0.014 to 0.020 | 0.048 to 0.092 | TurboWarp |
| Text | 0.014 to 0.025 | 0.006 to 0.010 | 0.020 to 0.049 | TurboWarp |
| Plain loop turns in 2 s | 1.8 to 3.2 million | 8.8 to 10.4 million | 0.66 to 1.38 million | TurboWarp |
| Clone frames in 3 s | 86 to 91 | 44 to 50 (busy machine) | 66 to 85 | Scratch |

Build p now beats real Scratch on count loop and if/compare, about even on maths; still slower than Scratch on lists, pen, text and plain loops. TurboWarp wins every speed row. Owner's game rows not measured (game not available to lane C).

### 26 Nov 2026 ~17:30 UTC, lane C, G-Warp build p (v15.70.17) re-measured, bench.sb3, seconds (lower is better)

Scratch and G-Warp: `ref/bench.js` 2 runs + 2 runs inside `tw/twbench.js`; TurboWarp: `twbench.js` 2 runs. First twbench run had other tests on the machine.

| Test | Scratch | TurboWarp | G-Warp build p | Winner |
|---|---|---|---|---|
| Count loop | 0.037 to 0.070 | 0.001 | 0.021 to 0.047 | TurboWarp |
| Maths | 0.053 to 0.154 | 0.004 to 0.005 | 0.045 to 0.171 | TurboWarp |
| Lists | 0.024 to 0.051 | 0.004 to 0.007 | 0.069 to 0.203 | TurboWarp |
| If / compare | 0.038 to 0.114 | 0.002 to 0.003 | 0.017 to 0.050 | TurboWarp |
| Pen | 0.017 to 0.024 | 0.012 to 0.019 | 0.041 to 0.073 | TurboWarp |
| Text | 0.012 to 0.016 | 0.002 to 0.004 | 0.014 to 0.096 | TurboWarp |
| Plain loop turns in 2 s | 1.95 to 4.6 million | 10.7 to 15.5 million | 0.62 to 2.0 million | TurboWarp |
| Clone frames in 3 s | 91 | 76 to 91 | 69 to 89 | tie (quiet machine) |

Same build as the 15:40 row, so no change expected; numbers agree. TurboWarp wins every speed row; G-Warp beats Scratch on count loop and if/compare, about even on maths and text, 2 to 3 times slower on lists, pen and plain loops. Owner's game rows not measured.

### 2026-11-26 ~19:40 UTC, build p again (bench.sb3, one run each, same machine)

| Test | Scratch | TurboWarp | G-Warp build p | Winner |
|---|---|---|---|---|
| Count loop | 0.057 | 0.001 | 0.026 | TurboWarp |
| Maths | 0.059 | 0.005 | 0.070 | TurboWarp |
| Lists | 0.033 | 0.003 | 0.102 to 0.107 | TurboWarp |
| If / compare | 0.049 to 0.051 | 0.001 | 0.020 to 0.021 | TurboWarp |
| Pen | 0.021 to 0.022 | 0.013 | 0.051 to 0.053 | TurboWarp |
| Text | 0.016 to 0.017 | 0.002 | 0.020 to 0.025 | TurboWarp |
| Plain loop turns in 2 s | 2.9 to 3.2 million | 13.0 million | 1.39 to 1.45 million | TurboWarp |
| Clone frames in 3 s | 91 | 80 | 84 to 85 | Scratch |

Same build, numbers inside the earlier ranges. TurboWarp still wins every row. Owner's game rows not measured.

### 2026-11-26 ~21:40 UTC, build p again (bench.sb3, quiet machine after tests; Scratch/G-Warp from ref/bench.js, TurboWarp from tw/twbench.js)

| Test | Scratch | TurboWarp | G-Warp build p | Winner |
|---|---|---|---|---|
| Count loop | 0.045 to 0.046 | 0.001 | 0.029 to 0.039 | TurboWarp |
| Maths | 0.070 to 0.072 | 0.005 | 0.074 to 0.081 | TurboWarp |
| Lists | 0.037 to 0.040 | 0.003 | 0.107 to 0.116 | TurboWarp |
| If / compare | 0.054 to 0.055 | 0.002 | 0.020 to 0.028 | TurboWarp |
| Pen | 0.022 to 0.035 | 0.011 | 0.055 to 0.064 | TurboWarp |
| Text | 0.017 to 0.032 | 0.002 | 0.026 to 0.045 | TurboWarp |
| Plain loop turns in 2 s | 2.7 to 3.2 million | 13.3 million | 1.33 to 1.39 million | TurboWarp |
| Clone frames in 3 s | 91 | 84 | 87 | Scratch |

Same build, numbers inside earlier ranges. TurboWarp wins every speed row. A run under load (tests in parallel) gave G-Warp pen 0.147 and loops 0.36 million: discard. Owner's game rows not measured.

## Table 3 - 26 Nov 2026 19:40, G-Warp build q (v15.70.18). bench40, seconds, 2 runs

| Test | Scratch | TurboWarp | G-Warp build p | G-Warp build q |
|---|---|---|---|---|
| Count loop | 1.033 | 0.005 | 0.17 to 0.32 | 0.13 to 0.24 |
| Maths | 1.783 | 0.105 | 0.65 to 0.77 | 0.33 to 0.36 |
| Lists | 1.101 | 0.035 | 2.06 to 2.26 | 0.65 to 0.72 |
| If / compare | 1.659 | 0.010 | 0.62 to 0.67 | 0.26 to 0.27 |
| Pen | 0.422 | 0.039 | 2.12 to 2.73 | 1.63 to 1.78 |
| Text | 2.536 | 0.029 | 0.23 to 0.32 | 0.12 |

Game: G-Warp 27.0 steps/s, 9.2 ms script per step; Scratch 29.8, 10.5 ms. TurboWarp still wins every row.
### 2026-11-26 ~23:50 UTC, build p again (bench.sb3, quiet machine after tests; two runs of tw/twbench.js, all three engines in the same run)

| Test | Scratch | TurboWarp | G-Warp build p | Winner |
|---|---|---|---|---|
| Count loop | 0.041 to 0.043 | 0.001 | 0.020 to 0.027 | TurboWarp |
| Maths | 0.056 to 0.059 | 0.004 to 0.005 | 0.045 to 0.064 | TurboWarp |
| Lists | 0.026 to 0.030 | 0.003 to 0.008 | 0.081 to 0.083 | TurboWarp |
| If / compare | 0.042 to 0.049 | 0.001 to 0.002 | 0.019 to 0.022 | TurboWarp |
| Pen | 0.019 | 0.009 | 0.046 to 0.047 | TurboWarp |
| Text | 0.014 | 0.003 | 0.013 to 0.018 | TurboWarp |
| Plain loop turns in 2 s | 3.7 to 3.8 million | 15.5 to 16.7 million | 1.55 to 1.70 million | TurboWarp |
| Clone frames in 3 s | 91 | 90 to 91 | 90 | tie |

Same build, numbers inside earlier ranges (this machine was a bit faster). TurboWarp wins every speed row; G-Warp is still slower than Scratch on lists, pen and plain loops. Owner's game rows not measured.

### 27 Nov 2026 ~02:00 UTC, lane C, build q (v15.70.18), bench.sb3, twbench.js twice (seconds per test, lower is better)

| Test | Scratch | TurboWarp | G-Warp build q | Winner |
|---|---|---|---|---|
| Count loop | 0.039 to 0.042 | 0.000 | 0.015 to 0.024 | TurboWarp |
| Maths | 0.054 to 0.071 | 0.005 to 0.006 | 0.032 | TurboWarp |
| Lists | 0.025 to 0.038 | 0.003 to 0.006 | 0.029 to 0.035 | TurboWarp |
| If / compare | 0.043 to 0.050 | 0.001 to 0.002 | 0.013 to 0.022 | TurboWarp |
| Pen | 0.021 to 0.024 | 0.011 to 0.012 | 0.033 to 0.040 | TurboWarp |
| Text | 0.015 to 0.023 | 0.003 to 0.006 | 0.018 | TurboWarp |
| Plain loop turns in 2 s | 3.5 to 3.9 million | 15.4 to 16.2 million | 1.57 to 1.97 million | TurboWarp |
| Clone frames in 3 s | 91 | 87 to 88 | 84 to 87 | Scratch |

Build q is faster than build p on lists (about 0.08 -> 0.03, now close to Scratch), pen and text. Same run, bench.js once each: pen p 0.081 / q 0.041, text p 0.045 / q 0.016 (p run looked noisy). TurboWarp still wins every speed row; G-Warp is still behind Scratch on pen and plain loops. Owner's game rows not measured.

### 2026-11-27 ~03:50 UTC, build q again (lane C, bench.sb3, twbench.js twice; seconds, lower is better unless "in N s")

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.044 to 0.072 | 0.000 to 0.001 | 0.022 to 0.025 | TurboWarp |
| Maths | 0.065 to 0.069 | 0.005 to 0.006 | 0.039 to 0.050 | TurboWarp |
| Lists | 0.031 to 0.032 | 0.004 to 0.005 | 0.052 to 0.058 (bench.js: 0.039 to 0.044) | TurboWarp |
| If / compare | 0.050 to 0.051 | 0.001 | 0.014 to 0.023 | TurboWarp |
| Pen | 0.022 to 0.023 | 0.013 to 0.018 | 0.040 to 0.048 | TurboWarp |
| Text | 0.017 | 0.002 to 0.004 | 0.010 to 0.031 | TurboWarp |
| Plain loop turns in 2 s | 2.9 to 3.0 million | 12.6 to 14.2 million | 1.36 to 1.37 million | TurboWarp |
| Clone frames in 3 s | 91 | 75 to 85 | 83 | Scratch |

Same build as last row; machine looked slower this run (lists slower than last time on the same build). G-Warp beats Scratch on count loop, maths, if/compare; loses on lists, pen, plain loops. TurboWarp wins every speed row. Owner's game rows not measured.

### 2026-11-27 ~05:50 UTC, build q again (lane C, bench.sb3, twbench.js twice; seconds, lower is better unless "in N s")

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.036 to 0.039 | 0.000 | 0.017 to 0.024 | TurboWarp |
| Maths | 0.056 to 0.057 | 0.004 to 0.008 | 0.021 to 0.038 | TurboWarp |
| Lists | 0.026 to 0.043 | 0.002 | 0.033 to 0.049 | TurboWarp |
| If / compare | 0.045 to 0.050 | 0.001 to 0.003 | 0.015 to 0.022 | TurboWarp |
| Pen | 0.018 to 0.030 | 0.011 to 0.012 | 0.033 to 0.034 | TurboWarp |
| Text | 0.015 to 0.017 | 0.002 to 0.004 | 0.011 to 0.018 | TurboWarp |
| Plain loop turns in 2 s | 3.9 to 4.1 million | 16.0 to 17.4 million | 1.47 to 1.86 million | TurboWarp |
| Clone frames in 3 s | 91 | 86 to 88 | 84 to 86 | Scratch |

Same build as the last rows, numbers agree. TurboWarp wins every speed row; G-Warp beats Scratch on count loop, maths, if/compare and text, loses on lists (noisy), pen and plain loops. Owner's game rows not measured.

### 2026-11-27 ~07:50 UTC, build q again (lane C, bench.sb3, twbench.js twice; seconds, lower is better unless "in N s")

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.054 to 0.062 | 0.000 to 0.002 | 0.022 to 0.023 | TurboWarp |
| Maths | 0.063 to 0.086 | 0.005 to 0.006 | 0.038 to 0.046 | TurboWarp |
| Lists | 0.026 to 0.052 | 0.002 to 0.003 | 0.029 to 0.047 (bench.js: 0.031 to 0.034) | TurboWarp |
| If / compare | 0.042 to 0.060 | 0.001 to 0.002 | 0.016 to 0.020 | TurboWarp |
| Pen | 0.019 | 0.013 to 0.017 | 0.038 to 0.043 | TurboWarp |
| Text | 0.014 | 0.002 to 0.003 | 0.011 to 0.012 | TurboWarp |
| Plain loop turns in 2 s | 3.6 to 4.1 million | 15.2 to 15.4 million | 1.75 to 2.03 million | TurboWarp |
| Clone frames in 3 s | 90 to 91 | 85 to 88 | 83 to 86 | Scratch |

Same build, numbers agree with the last rows. TurboWarp wins every speed row. Owner's game rows not measured.

### 27 Nov 2026 ~10:05 UTC, lane C, build q again (bench.sb3, twbench.js twice + bench.js once, same machine)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.039 to 0.043 | 0.001 to 0.002 | 0.010 to 0.016 | TurboWarp |
| Maths | 0.048 to 0.057 | 0.005 | 0.023 to 0.024 | TurboWarp |
| Lists | 0.022 to 0.025 | 0.002 | 0.025 to 0.032 | TurboWarp |
| If / compare | 0.035 to 0.038 | 0.001 to 0.002 | 0.010 to 0.018 | TurboWarp |
| Pen | 0.014 to 0.017 | 0.010 to 0.011 | 0.029 to 0.041 | TurboWarp |
| Text | 0.011 to 0.012 | 0.001 to 0.002 | 0.009 to 0.013 | TurboWarp |
| Plain loop turns in 2 s | 4.8 to 5.1 million | 19.5 to 20.0 million | 2.39 to 2.51 million | TurboWarp |
| Clone frames in 3 s | 91 | 90 to 91 | 90 | Scratch/TurboWarp |

Machine was quicker than last run (all three faster). Same order as before: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, loses on pen and plain loops. Owner's game rows not measured.

### 27 Nov 2026 ~11:50 UTC, lane C, build q again (bench.sb3, twbench.js twice, same machine)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.040 to 0.055 | 0.001 | 0.013 to 0.014 | TurboWarp |
| Maths | 0.053 to 0.068 | 0.004 to 0.006 | 0.025 to 0.034 | TurboWarp |
| Lists | 0.025 to 0.035 | 0.004 to 0.006 | 0.034 to 0.042 | TurboWarp |
| If / compare | 0.043 to 0.070 | 0.001 | 0.014 to 0.015 | TurboWarp |
| Pen | 0.018 to 0.023 | 0.012 to 0.017 | 0.036 to 0.041 | TurboWarp |
| Text | 0.015 to 0.016 | 0.004 to 0.005 | 0.011 to 0.020 | TurboWarp |
| Plain loop turns in 2 s | 3.5 to 3.6 million | 15.3 million | 1.82 to 1.88 million | TurboWarp |
| Clone frames in 3 s | 91 | 82 to 84 | 81 to 83 | Scratch |

Machine slower than the 10:05 run. Same order: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, loses on lists (this run), pen and plain loops. Owner's game rows not measured.

### 27 Nov 2026 ~13:45 UTC, lane C, build q again (bench.sb3, twbench.js twice; 1st run while the test list ran in the background)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.037 to 0.058 | 0.001 | 0.019 to 0.020 | TurboWarp |
| Maths | 0.054 to 0.087 | 0.005 to 0.006 | 0.032 to 0.039 | TurboWarp |
| Lists | 0.027 to 0.028 | 0.003 to 0.007 | 0.036 to 0.062 | TurboWarp |
| If / compare | 0.042 to 0.049 | 0.001 to 0.005 | 0.017 to 0.036 | TurboWarp |
| Pen | 0.019 to 0.029 | 0.013 to 0.017 | 0.035 to 0.067 | TurboWarp |
| Text | 0.015 to 0.017 | 0.001 to 0.003 | 0.008 to 0.024 | TurboWarp |
| Plain loop turns in 2 s | 2.9 to 3.6 million | 13.5 to 15.9 million | 0.91 to 1.30 million | TurboWarp |
| Clone frames in 3 s | 91 | 81 to 85 | 75 to 81 | Scratch |

Machine slow and busy. Same order: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, loses on lists, pen and plain loops. Owner's game rows not measured.

### 27 Nov 2026 ~15:50 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.043 to 0.044 | 0.000 | 0.023 to 0.038 | TurboWarp |
| Maths | 0.065 to 0.075 | 0.006 to 0.007 | 0.046 to 0.047 | TurboWarp |
| Lists | 0.031 | 0.004 to 0.005 | 0.048 to 0.056 | TurboWarp |
| If / compare | 0.047 to 0.050 | 0.003 to 0.004 | 0.016 to 0.017 | TurboWarp |
| Pen | 0.020 to 0.021 | 0.011 to 0.012 | 0.039 to 0.042 | TurboWarp |
| Text | 0.016 | 0.002 to 0.003 | 0.010 to 0.016 | TurboWarp |
| Plain loop turns in 2 s | 3.07 to 3.22 million | 11.9 to 13.5 million | 1.45 to 1.54 million | TurboWarp |
| Clone frames in 3 s | 91 | 80 to 81 | 82 to 85 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 27 Nov 2026 ~18:10 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.043 to 0.060 | 0.001 | 0.018 to 0.028 | TurboWarp |
| Maths | 0.057 to 0.082 | 0.006 | 0.031 to 0.045 | TurboWarp |
| Lists | 0.028 to 0.046 | 0.003 | 0.040 | TurboWarp |
| If / compare | 0.065 to 0.071 | 0.001 to 0.002 | 0.014 to 0.023 | TurboWarp |
| Pen | 0.024 to 0.029 | 0.012 to 0.015 | 0.029 to 0.037 | TurboWarp |
| Text | 0.014 to 0.024 | 0.001 | 0.012 to 0.017 | TurboWarp |
| Plain loop turns in 2 s | 3.11 to 3.22 million | 14.2 to 14.6 million | 1.49 to 1.68 million | TurboWarp |
| Clone frames in 3 s | 91 | 78 to 79 | 80 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 27 Nov 2026 ~19:50 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished; machine slower this run)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.057 to 0.068 | 0.001 | 0.022 to 0.024 | TurboWarp |
| Maths | 0.065 to 0.132 | 0.006 to 0.007 | 0.029 to 0.042 | TurboWarp |
| Lists | 0.039 to 0.059 | 0.005 to 0.006 | 0.032 to 0.073 | TurboWarp |
| If / compare | 0.053 to 0.118 | 0.001 to 0.004 | 0.032 to 0.034 | TurboWarp |
| Pen | 0.029 to 0.036 | 0.013 to 0.014 | 0.042 to 0.043 | TurboWarp |
| Text | 0.018 to 0.029 | 0.004 to 0.010 | 0.016 | TurboWarp |
| Plain loop turns in 2 s | 1.70 to 2.22 million | 10.2 to 10.7 million | 0.84 to 0.97 million | TurboWarp |
| Clone frames in 3 s | 91 | 63 to 69 | 81 to 82 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, loses on pen and plain loops; lists mixed this run. Owner's game rows not measured.

### 27 Nov 2026 ~21:50 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.035 to 0.041 | 0.000 | 0.016 to 0.019 | TurboWarp |
| Maths | 0.052 to 0.057 | 0.005 to 0.007 | 0.021 to 0.029 | TurboWarp |
| Lists | 0.025 to 0.027 | 0.002 to 0.003 | 0.033 to 0.036 | TurboWarp |
| If / compare | 0.041 to 0.049 | 0.001 | 0.017 to 0.024 | TurboWarp |
| Pen | 0.018 to 0.019 | 0.009 to 0.011 | 0.034 to 0.036 | TurboWarp |
| Text | 0.014 | 0.001 | 0.008 to 0.011 | TurboWarp |
| Plain loop turns in 2 s | 3.18 to 4.17 million | 16.1 to 17.3 million | 1.42 to 1.80 million | TurboWarp |
| Clone frames in 3 s | 91 | 89 to 90 | 84 to 87 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~00:15 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.043 to 0.045 | 0.001 | 0.018 to 0.025 | TurboWarp |
| Maths | 0.058 to 0.059 | 0.006 to 0.009 | 0.038 to 0.042 | TurboWarp |
| Lists | 0.027 | 0.003 | 0.041 to 0.058 | TurboWarp |
| If / compare | 0.044 | 0.002 | 0.021 to 0.031 | TurboWarp |
| Pen | 0.018 to 0.023 | 0.012 to 0.015 | 0.038 to 0.054 | TurboWarp |
| Text | 0.014 to 0.015 | 0.003 to 0.004 | 0.012 to 0.016 | TurboWarp |
| Plain loop turns in 2 s | 3.44 to 3.60 million | 15.1 to 16.0 million | 1.57 to 1.92 million | TurboWarp |
| Clone frames in 3 s | 91 | 75 to 85 | 83 to 84 | Scratch |

Same picture (machine a bit slower this run): TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, about equal on text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~02:10 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.037 | 0.001 | 0.014 to 0.017 | TurboWarp |
| Maths | 0.059 to 0.060 | 0.003 to 0.004 | 0.021 to 0.030 | TurboWarp |
| Lists | 0.030 to 0.037 | 0.003 to 0.004 | 0.027 to 0.044 | TurboWarp |
| If / compare | 0.048 to 0.062 | 0.001 | 0.011 to 0.028 | TurboWarp |
| Pen | 0.020 to 0.021 | 0.010 to 0.012 | 0.030 to 0.043 | TurboWarp |
| Text | 0.014 to 0.016 | 0.002 to 0.003 | 0.012 | TurboWarp |
| Plain loop turns in 2 s | 4.09 million | 17.3 to 18.1 million | 2.09 to 2.15 million | TurboWarp |
| Clone frames in 3 s | 91 | 90 | 88 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, lists mixed, loses on pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~04:10 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.038 to 0.039 | 0.000 to 0.002 | 0.016 to 0.027 | TurboWarp |
| Maths | 0.059 | 0.003 to 0.007 | 0.036 to 0.050 | TurboWarp |
| Lists | 0.026 to 0.027 | 0.003 to 0.004 | 0.040 to 0.047 | TurboWarp |
| If / compare | 0.041 to 0.042 | 0.001 to 0.002 | 0.014 to 0.020 | TurboWarp |
| Pen | 0.018 to 0.019 | 0.010 to 0.012 | 0.037 to 0.054 | TurboWarp |
| Text | 0.014 | 0.003 | 0.013 | TurboWarp |
| Plain loop turns in 2 s | 3.87 to 4.03 million | 15.0 to 16.7 million | 1.95 to 2.15 million | TurboWarp |
| Clone frames in 3 s | 91 | 84 to 90 | 84 to 87 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, equal on text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~06:05 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list finished)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.038 to 0.042 | 0.000 to 0.001 | 0.019 to 0.026 | TurboWarp |
| Maths | 0.055 to 0.056 | 0.004 to 0.005 | 0.036 to 0.041 | TurboWarp |
| Lists | 0.026 | 0.002 to 0.003 | 0.043 to 0.045 | TurboWarp |
| If / compare | 0.042 to 0.045 | 0.001 | 0.021 to 0.024 | TurboWarp |
| Pen | 0.017 to 0.018 | 0.011 to 0.012 | 0.031 to 0.047 | TurboWarp |
| Text | 0.013 | 0.001 to 0.002 | 0.008 to 0.017 | TurboWarp |
| Plain loop turns in 2 s | 3.58 to 4.00 million | 14.8 to 17.9 million | 2.02 to 2.20 million | TurboWarp |
| Clone frames in 3 s | 91 | 83 to 84 | 84 to 85 | Scratch |

Same picture as before: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, about equal on text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~08:30 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list; machine slower than last run)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.047 to 0.076 | 0.000 | 0.027 to 0.029 | TurboWarp |
| Maths | 0.061 to 0.079 | 0.005 to 0.006 | 0.041 to 0.051 | TurboWarp |
| Lists | 0.029 to 0.034 | 0.004 | 0.030 to 0.043 | TurboWarp |
| If / compare | 0.047 to 0.081 | 0.001 to 0.002 | 0.014 to 0.032 | TurboWarp |
| Pen | 0.020 to 0.029 | 0.010 to 0.015 | 0.037 to 0.050 | TurboWarp |
| Text | 0.019 to 0.020 | 0.002 to 0.003 | 0.018 to 0.022 | TurboWarp |
| Plain loop turns in 2 s | 2.43 to 2.50 million | 12.5 to 13.5 million | 0.96 to 1.36 million | TurboWarp |
| Clone frames in 3 s | 91 | 68 to 78 | 81 to 84 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, about equal on text, loses on pen and plain loops (lists about equal this run). Owner's game rows not measured.

### 28 Nov 2026 ~10:55 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.034 to 0.043 | 0.001 | 0.018 to 0.020 | TurboWarp |
| Maths | 0.053 to 0.059 | 0.006 to 0.008 | 0.032 to 0.048 | TurboWarp |
| Lists | 0.026 to 0.028 | 0.002 to 0.003 | 0.033 to 0.037 | TurboWarp |
| If / compare | 0.045 to 0.048 | 0.001 to 0.002 | 0.018 to 0.021 | TurboWarp |
| Pen | 0.018 to 0.020 | 0.010 to 0.014 | 0.034 to 0.044 | TurboWarp |
| Text | 0.014 to 0.024 | 0.002 to 0.005 | 0.008 to 0.009 | TurboWarp |
| Plain loop turns in 2 s | 3.82 to 3.92 million | 14.8 to 15.6 million | 1.68 to 1.97 million | TurboWarp |
| Clone frames in 3 s | 91 | 88 to 89 | 85 to 88 | Scratch |

Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~12:35 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.043 to 0.053 | 0.000 to 0.001 | 0.016 to 0.026 | TurboWarp |
| Maths | 0.066 to 0.068 | 0.006 to 0.007 | 0.032 to 0.040 | TurboWarp |
| Lists | 0.029 to 0.044 | 0.002 to 0.003 | 0.041 to 0.047 | TurboWarp |
| If / compare | 0.042 to 0.070 | 0.001 to 0.003 | 0.013 to 0.020 | TurboWarp |
| Pen | 0.018 to 0.020 | 0.014 to 0.016 | 0.028 to 0.043 | TurboWarp |
| Text | 0.012 to 0.016 | 0.003 to 0.007 | 0.009 to 0.012 | TurboWarp |
| Plain loop turns in 2 s | 3.51 to 3.59 million | 15.3 to 15.6 million | 1.95 to 2.00 million | TurboWarp |
| Clone frames in 3 s | 91 | 86 to 87 | 85 to 88 | Scratch |

Same picture as before: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if/text, loses on lists, pen and plain loops. Owner's game rows not measured.

### 28 Nov 2026 ~14:20 UTC, lane C, build q again (bench.sb3, twbench.js twice, after the test list)

| Test | Scratch | TurboWarp | G-Warp q | Best |
|---|---|---|---|---|
| Count loop | 0.047 to 0.048 | 0.001 | 0.023 to 0.028 | TurboWarp |
| Maths | 0.074 to 0.078 | 0.005 | 0.036 to 0.043 | TurboWarp |
| Lists | 0.031 to 0.046 | 0.004 to 0.005 | 0.043 to 0.059 | TurboWarp |
| If / compare | 0.047 to 0.052 | 0.002 to 0.005 | 0.024 to 0.027 | TurboWarp |
| Pen | 0.024 to 0.026 | 0.015 to 0.018 | 0.039 to 0.045 | TurboWarp |
| Text | 0.014 to 0.015 | 0.005 to 0.006 | 0.013 to 0.020 | TurboWarp |
| Plain loop turns in 2 s | 2.94 to 2.99 million | 11.3 to 13.1 million | 1.35 to 1.76 million | TurboWarp |
| Clone frames in 3 s | 91 | 68 to 80 | 77 to 82 | Scratch |

Slower machine this run (all three lower). Same picture: TurboWarp wins every speed row; G-Warp beats Scratch on count/maths/if, about even on text, loses on lists, pen and plain loops. Owner's game rows not measured.

## Table 4 - 29 Nov 2026 ~19:00 US Eastern, G-Warp stage 2.4 (lane A mission "beat TurboWarp"). In work/, NOT on the PC yet.

The owner's fair test, `tools/tw/fair2.js` on bench40.sb3: one page per engine, a warm-up run, then 7 runs each (TurboWarp and G-Warp take
turns), middle value. Seconds, lower is better. TurboWarp = its own packager (3.14.0, compiler on, 30 FPS, Turbo off), a closed box.
Plain loops and clones are measured with fresh pages (`tools/tw/fair.js`, 3 runs): in bench40 TurboWarp's plain-loop number is broken (its
Pen test's lines are drawn at the next screen frame, which takes over 2 s with this machine's software graphics, so its timer jumps).

| Test | TurboWarp | G-Warp 2.3 (28 Nov, same machine today) | G-Warp 2.4 | Winner |
|---|---|---|---|---|
| Count loop | 0.009 | 0.065 | 0.005 | **G-Warp** |
| Maths | 0.104 | 0.230 | 0.095 | **G-Warp** |
| Lists | 0.036 | 0.177 | 0.052 | TurboWarp |
| If / compare | 0.013 | 0.168 | 0.009 | **G-Warp** |
| Pen | 0.036 | 2.246 | 1.846 | TurboWarp |
| Text | 0.042 | 0.115 | 0.027 | **G-Warp** |
| Plain loop turns in 2 s (bench.sb3, higher is better) | 14.4 million | 3.2 million | 105.8 million | **G-Warp** |
| Clone frames in 3 s (clones alone, higher is better) | 91 | - | 91 | same |

Every run (bench40, warm-up + 7): TurboWarp count 0.065 0.007 0.009 0.009 0.065 0.006 0.059 / G-Warp 0.007 0.005 0.014 0.008 0.003 0.003 0.005;
maths 0.135 0.098 0.097 0.104 0.113 0.095 0.104 / 0.094 0.093 0.164 0.095 0.088 0.111 0.114; lists 0.059 0.030 0.031 0.028 0.048 0.036 0.043 /
0.054 0.052 0.148 0.099 0.042 0.040 0.040; if 0.022 0.010 0.009 0.013 0.015 0.012 0.018 / 0.012 0.012 0.012 0.009 0.007 0.008 0.008;
text 0.077 0.032 0.034 0.062 0.042 0.040 0.044 / 0.032 0.021 0.031 0.052 0.016 0.027 0.018. Plain loops (bench.sb3): 13.6 14.6 14.4 million / 108.0 102.7 105.8 million.

Honest notes:
- 5 rows won, 1 the same, 2 lost. Count loop, maths and if / compare are won by a few milliseconds: they hold in the middle values, single
  runs can go either way. Text is won by about 1.5 times, plain loops by about 7 times.
- One run of the SMALL bench on a fresh page (no warm-up) still goes to TurboWarp on the 6 timed rows (0.001-0.011 s, where G-Warp's first
  run costs of 1-3 ms decide it). The owner's rule is warm-up + runs, middle value.
- Lists: G-Warp keeps list items as text (TurboWarp and Scratch keep numbers), so it turns numbers into text and back on every item.
- Pen: G-Warp draws every line at once on the 2D canvas (1.8 s of the 1.85 s is drawing); TurboWarp draws at the next screen frame.
- Same answers: the 53 referee projects give exactly the numbers of stage 2.3 (real Scratch as referee), t_par 0 / 53 and t_par2 0 / 28
  failures, the owner's game plays the same (20.9 and 21.6 steps per second against 20.3 and 23.5 for stage 2.3 in the same runs).

What made the difference (gw-fast.js stage 2.4, app.html timer):
- Hot loops: a repeat / repeat until whose inside is only made set / change / list / if blocks runs as a plain JavaScript loop on its own
  locals (inside run without screen refresh, or while no other script runs and no redraw was asked, Scratch's rule for going on inside a
  frame). From the 2nd pass on, a variable that is always set to a number is used as a number.
- Scratch's timer: the timer now moves once per frame like Scratch's (it read the live clock, which costs about 0.2 microseconds a read here).
- Smaller things: mod by a plain positive number without a division, the length of a join without making the text, the length of a number's
  text without making it, letter / maths / compares on known numbers, days since 2000 as made code, My Block code written when a run starts.

## Table 5 - 30 Nov 2026 ~04:30 US Eastern, G-Warp stage 2.5 (owner chat, lane A mission "win Pen and Lists"). In work/, NOT on the PC or the website yet.

Same fair test as Table 4 (`tools/tw/fair2.js` on bench40.sb3: one page per engine, warm-up, 7 runs, engines take turns, middle value; Turbo off,
30 FPS; plain loops and clones with `fair.js` on bench.sb3, fresh pages, 3 runs). Seconds, lower is better.

| Test | TurboWarp | G-Warp 2.4 (same machine, today) | G-Warp 2.5 | Winner |
|---|---|---|---|---|
| Count loop | 0.005 | 0.006 | 0.004 | **G-Warp** |
| Maths | 0.087 | 0.081 | 0.090 | same (3 of 4 runs of the table today went to G-Warp, this one to TurboWarp) |
| Lists | 0.031 | 0.089 | 0.047 | TurboWarp |
| If / compare | 0.012 | 0.010 | 0.008 | **G-Warp** |
| Pen | 0.036 | 1.755 | 0.025 | **G-Warp** (was 50 times behind) |
| Text | 0.042 | 0.021 | 0.020 | **G-Warp** |
| Plain loop turns in 2 s (higher is better) | 14.3 million | - | 80.2 million | **G-Warp** |
| Clone frames in 3 s (higher is better) | 76 | - | 81 | same |

Every run of the last table (TurboWarp / G-Warp): count 0.050 0.004 0.008 0.004 0.005 0.005 0.004 / 0.004 0.007 0.020 0.005 0.003 0.003 0.004;
maths 0.167 0.078 0.080 0.087 0.098 0.090 0.076 / 0.075 0.079 0.128 0.098 0.100 0.069 0.090; lists 0.054 0.029 0.040 0.029 0.031 0.037 0.023 /
0.047 0.056 0.133 0.093 0.041 0.034 0.035; if 0.017 0.013 0.008 0.012 0.011 0.012 0.008 / 0.011 0.011 0.012 0.008 0.007 0.005 0.005;
pen 0.036 0.039 0.031 0.034 0.039 0.037 0.026 / 0.038 0.025 0.024 0.025 0.042 0.024 0.025; text 0.048 0.048 0.030 0.042 0.034 0.047 0.034 /
0.020 0.019 0.020 0.023 0.020 0.013 0.013. Two earlier 7-run tables today gave pen 0.031 / 0.033 (before the number buffer) and 0.032 / 0.025.

What was wrong with Pen (found with a profile of a pen-only project, `tools/gwt/mkpen40.py`):
1. `Pen.ctx()` asked the canvas for its context through the wrapped `getContext`, which draws the waiting lines first. So every line was its
   own stroke: the 26 Nov "collect lines, one stroke" never collected anything. Fixed: the pen's own drawing takes the kept context.
2. A go to x y went through the go-between: values written as text into the block's hidden boxes, 5 wrapper layers, the sprite measured again
   for the fence (`GW.spriteBounds`), the colour text built again, `getElementById` twice. About 3 millionths of a second per move.
   Now: go to x y / set x / set y / change x / change y are made code (`rt.gx` -> `GW.__fastMove`), the fence box is measured once per costume /
   size / direction / rotation style (`fenceFast`), the pen colour text is kept until the colour changes, the pen canvas is looked up once per
   frame, the waiting lines sit in one kept number buffer, and a move block may sit in a hot loop inside run without screen refresh.
3. With 1 and 2 the 160,000 lines no longer reach the 0.5 s limit of run without screen refresh in the middle of the test, so the drawing
   itself (2.7 - 3 s on this machine's software graphics, TurboWarp: "over 2 s") happens at the end of the frame, as TurboWarp's does.
   The row measures script time for both engines; on a PC with a graphics card the drawing is milliseconds for both.

Honest notes:
- Lists is still TurboWarp's (about 1.3 - 1.5 times). Two small tries (ready-made number texts, a shorter item read) did not help and were
  taken out. The real cause stays: G-Warp keeps list items as text. Keeping numbers as numbers (like Scratch) needs a check of every reader
  of a list (monitors, contains, save, the old evaluator) - the next job.
- Maths, count and if are a few milliseconds apart: middle values hold, single runs go either way.
- bench40's own plain-loop number is now broken for G-Warp too (1.000): the 3 s drawing frame after the pen test makes the timer jump, the
  same thing Table 4 noted for TurboWarp. The plain-loop row comes from bench.sb3 on fresh pages, as before.
- Same answers: t_par 0 / 53 and t_par2 0 / 28 failures; referee (real Scratch) par 58/60, par2 40/40, probe 72/72, mini 22/22, nat 15/15,
  join 19/19, stop 17/17, ep 19/19, par3 157/159, par4 and the lane C zoo (motion 40/41, ctrl 37/37, order 75/76, proc 32/34, quirk 44/46,
  waitu 35/35, lay8 37/38, vol 38/39): every count and every differing line the same as stage 2.4 on the same machine. The 53-check exam
  (team/claude/bench/exam.sb3): 53 / 53.
- New test `tools/gwt/mkmove.py` + `cmpmv.js` (500 recorded positions: 16 targets x 5 size / direction / rotation settings, set / change,
  text, Infinity, NaN, 1e308, in and outside run without screen refresh, a hot loop; then a pen picture with sizes 1 - 10, dots, a stamp,
  see-through lines and a clear): against stage 2.4, 490 positions the same and 10 different, all the same case: go to x (5 > 3) y (3 > 5)
  gave 0,0 and now gives 1,0. Real Scratch gives 1,0 (referee: 16 / 16 the same), so this is a fix. Pen picture: 0 pixels different.
- One real picture change: on pen.sb3, 14 pixels (of 22,113 inked) at the 4 corners of a size-3 square are a little lighter. Lines of one
  colour and size are now really drawn with one stroke, so where two of them overlap the soft edge is painted once, not twice. Against real
  Scratch's picture both builds differ in the same 5,673 pixels (edge smoothing), total difference 75,864 before and 76,076 now.
- Switches: `window.GW_FAST_MOVE = false` (moves through the go-between again), `window.GW_PEN_BATCH = false` (as before).


## Table 6 - 30 Nov 2026 ~10:00 US Eastern, G-Warp stage 2.6 (owner chat, lane A mission "tie first"). In work/, NOT on the PC or the website yet.

Same fair test (`tools/tw/fair2.js` on bench40.sb3: one page per engine, warm-up, 9 runs, engines take turns, middle value; Turbo off, 30 FPS).
Three full rounds, run one after the other. Seconds, lower is better. Only gw-fast.js changed (app.html is stage 2.5's).

| Test | TurboWarp (3 rounds) | G-Warp 2.6 (3 rounds) | Winner |
|---|---|---|---|
| Count loop | 0.008 / 0.011 / 0.006 | 0.004 / 0.003 / 0.004 | G-Warp |
| Maths | 0.091 / 0.105 / 0.099 | 0.082 / 0.091 / 0.097 | G-Warp (close: 2 - 13 %) |
| Lists | 0.030 / 0.038 / 0.030 | 0.024 / 0.028 / 0.025 | G-Warp |
| If / compare | 0.010 / 0.014 / 0.009 | 0.008 / 0.008 / 0.008 | G-Warp |
| Pen | 0.025 / 0.034 / 0.033 | 0.024 / 0.026 / 0.021 | G-Warp |
| Text | 0.035 / 0.047 / 0.036 | 0.018 / 0.015 / 0.020 | G-Warp |
| Plain loops in 2 s (bench.sb3, higher is better) | 14,579,191 | 88,391,834 | G-Warp |
| Clone frames in 3 s (bench.sb3, higher is better) | 80 | 85 | G-Warp |

What changed for Lists (all in gw-fast.js, each with an off switch):
1. Numbers stay numbers in a list when a hot loop adds or replaces them (`GW_LIST_NUM`). Infinity, NaN and -0 stay text, as before, so
   saving and undo keep them.
2. A counted loop that adds to a list once per pass, and touches that list nowhere else, makes room for all passes first and writes by
   position; the length is put right on every way out, also on an early stop or an error (`GW_LIST_PRESIZE`). Add loop: 18 -> 11 ms per 800,000.
3. Reading an item where a number is wanted goes straight to a number (`+item`, same rule as Number()), no "number or text" detour
   (`GW_LIST_NC`); replace stores with two plain stores. Read + replace loop: 12 - 17 -> about 8 ms per 800,000.
4. Small helpers written in place inside hot loops (`GW_FAST_INL`), no NaN check after + - x with a plain finite number (`GW_FAST_FIN`).

Honest notes:
- One thing changed in the test itself: G-Warp's green flag is now pressed from page code (the button's own click), the way TurboWarp's
  always was (`greenFlag()`). Before, G-Warp got a real mouse click and TurboWarp did not; the mouse click cost G-Warp's first loop
  2 - 6 ms on this machine (the hover / press repaint runs on the second core while the loop runs). `fair2.click.js` idea: put
  `g.click('#greenFlagBtn')` back to see the old way.
- Lists alone, 5 repeats in one run (`tools/tw/fair3.js` on list40.sb3, 11 runs): TurboWarp 0.016 - 0.021, G-Warp 0.019 - 0.026. So on
  lists only TurboWarp is still 1 - 3 ms ahead (5 - 15 %); inside the full test G-Warp's list row is ahead. Call Lists a tie, not a kill.
- bench.sb3 (the small 1x test, clock steps of 0.001 s, 3 runs): TurboWarp is 0.001 - 0.003 s ahead on count, maths, lists, if and text.
  G-Warp needs about 3 green flags to reach full speed there (flag 1: 2 / 6 / 5 / 2 / 9 / 6 ms, flag 4: 0 / 3 / 0 / 0 / 1 / 0 ms);
  TurboWarp is at its speed from flag 2. Warm-up is the next thing to look at (also: scripts are sometimes made a second time at flag 2).
- This machine's speed swings 2 - 3 times between minutes; only numbers from the same round compare.
- Same answers: t_par 0 / 53, t_par2 0 / 28; referee and zoo: every count and line the same as stage 2.5 (par's sprite position is random);
  move.sb3 16 / 16; exam 53 / 53; pen.sb3 the same 14 soft-edge pixels as 2.5.
- New test `tools/gwt/mklistpar.py` -> listpar.sb3 (numbers, fractions, -0, Infinity, NaN, text read as numbers, adds to a filled list,
  adds while reading the same list, adds inside an if, two adds per pass, booleans, delete / insert, 0 / 1 / 2.5 / -3 passes; with and
  without run without screen refresh; 32 values): stage 2.6 gives exactly what stage 2.4 gives. Against real Scratch 30 / 32; the 2 that
  differ hold 7 old differences, the same in 2.4: 1 / (an item that is -0) is Infinity (Scratch: -Infinity), and a list holding
  true / false answers "item # of" and "contains" differently. They go on the fix list.
- The pre-sized add loop, tested by hand: stopped after 4,096 passes -> length right, no gaps; run again -> finishes with the right last
  items; an error in the middle -> length right, no gaps.
- `tools/gwt/hotloops.js project.sb3 [flags]` prints the time of every hot loop per green flag and how often scripts were made.


## Table 7 - 30 Nov 2026 ~12:10 US Eastern, G-Warp stage 2.7 (owner: "tie or pass; where we are not tied, work on that alone; then a big bug test"). In work/, NOT on the PC or the website yet.

Looking for rows that were not tied found a row the fair test never had, and it was the biggest gap of all: calling a My Block.

| Test (`tools/gwt/mkcalls.py`, `tools/tw/fair3.js`, seconds) | TurboWarp | G-Warp 2.6 | G-Warp 2.7 |
|---|---|---|---|
| 200,000 calls of a My Block without inputs, in a loop | 0.000 - 0.001 | 0.30 - 0.39 | 0.000 - 0.001 |
| 200,000 calls of a My Block with 2 inputs, in a loop | 0.000 - 0.001 | 0.40 - 0.49 | 0.000 - 0.001 |
| 20,000 calls of two My Blocks (one with an if inside) | 0.000 | 0.07 - 0.10 | 0.000 - 0.001 |
| 2,000,000 calls, no inputs / 2 inputs (calls100.sb3, 7 runs, middle) | 0.002 / 0.006 | (about 3.5 / 4.3) | 0.003 / 0.005 |

The six timed rows of the fair test on the final 2.7 build (9 runs): count 0.005 / 0.003, maths 0.088 / 0.078, lists 0.028 / 0.021,
if 0.009 / 0.005, pen 0.030 / 0.023, text 0.027 / 0.013 (TurboWarp / G-Warp): all G-Warp.

What changed (gw-fast.js only):
1. A My Block call inside a hot loop is written out in place (`GW_FAST_INLINE_CALL`): no call, no frame, no generator. Inputs are worked
   out once, in order, before the inside (as a real call does); a typed value is used as it is. Only when there is exactly one definition
   of that name, all of the inside can be hot code, the block does not call itself (4 levels at most), and every input block inside names
   an input the block really has. Otherwise the call goes the normal way, as before.
2. Pass 1 of writing a script now also finds the variable names such an inside uses (they were unknown to the calling script).
3. A normal call keeps what the first call found (definition, inside, made code) on the call block until the code area changes
   (`GW_FAST_CALL`). The old call asked the page several times per call. Normal calls: 0.34 -> about 0.20 s per 200,000 without inputs.

Honest notes:
- Not tied yet: a My Block call that cannot be written in place (a loop or a wait inside, a block that calls itself, a call outside a
  loop) still costs about 1 millionth of a second; TurboWarp's costs almost nothing. Next job: such a block's inside as a plain
  function, not a generator, when it never has to pause.
- Lists alone (1 - 3 ms) and the first green flag on a fresh page (1 - 3 ms on count / if, 7 runs: 0.003 vs 0.001, 0.004 vs 0.001) are
  still TurboWarp's. Cause of the second: every script is made again at the second green flag (the first click changes the code area
  once), and new code starts cold.
- New test `tools/gwt/mkcallpar.py` -> callpar.sb3 (16 kinds of call, each in its own loop and mixed: typed inputs like 007 and empty,
  Infinity, an input that is a variable the block changes, nested calls, the same input name in both, an input name the block does not
  have, boolean inputs filled and empty, a block that calls itself, a not-warp block, moves, lists, a loop inside; with and without run
  without screen refresh): 24 / 24 the same as real Scratch, for 2.6 and for 2.7.

Big test (the whole section 5 list, on the 2.7 build):
- t_par 0 / 53, t_par2 0 / 28, t_thin 14 / 14, t_snap 7 / 7, t_grab OK (0 errors), t_undo OK, t_book2 10 / 10 (203 palette blocks),
  t_dragms OK, t_book 17 projects + the owner's game OK, save / reopen 19 projects + the game all OK, undo keeps the Book 18 projects +
  the game all OK.
- Referee (real Scratch): par 58/60, par2 40/40, probe 72/72, mini 22/22, nat 15/15, join 19/19, stop 17/17, ep 19/19, par3 157/159,
  par4 as stage 2.4, zoo motion 40/41, ctrl 37/37, order 75/76, proc 32/34, quirk 44/46, waitu 35/35, lay8 37/38, vol 38/39,
  move 16/16, listpar 30/32, callpar 24/24, exam 53/53. Every count as before.
- The owner's game reaches gameplay (state = play), no page errors. On it: G-Warp 26.3 steps a second (stage 2.4: 25.3), script time per
  step 5.3 ms (was 6.6); real Scratch 30.3 and 9.4 ms on this machine (software graphics hold the frame rate down, not the scripts).
- Looked at and not a G-Warp bug: the "Cannot read properties of undefined (reading 'length')" line in the par referee run comes from
  the real-Scratch page of the referee, not from G-Warp.
- `ref/bench.js` needs a file name now (it stopped with "path undefined"); the speed rows come from fair2 / fair3 instead.


## Table 8 - 30 Nov 2026 ~13:30 US Eastern, G-Warp stage 2.8 (owner: "now beat them on everything, by a margin"). In work/ (app.html + gw-fast.js), NOT on the PC or the website yet.

Seconds, lower is better, TurboWarp / G-Warp. Margin = how far G-Warp is ahead.

| Test | TurboWarp | G-Warp 2.8 | Margin |
|---|---|---|---|
| Count loop (bench40, 9 runs) | 0.009 | 0.003 | 6 ms |
| Maths | 0.090 | 0.074 | 16 ms |
| Lists | 0.027 | 0.020 | 7 ms |
| If / compare | 0.009 | 0.007 | 2 ms |
| Pen | 0.025 | 0.022 | 3 ms |
| Text | 0.029 | 0.017 | 12 ms |
| Lists alone, 5 repeats (list40, 11 runs) | 0.017 - 0.021 | 0.017 - 0.022 | tie (was TurboWarp by 1 - 3 ms) |
| - adding 800,000 items (listsplit40) | 0.014 - 0.018 | 0.012 - 0.014 | 2 - 4 ms |
| - read + replace 800,000 items | 0.004 - 0.005 | 0.005 | tie to 1 ms behind (was 0.008 - 0.009) |
| First green flag on a fresh page (bench.sb3, 7 runs): count / maths / lists / if / pen / text | 0.001 / 0.005 / 0.003 / 0.002 / 0.009 / 0.002 | 0.001 / 0.007 / 0.004 / 0.002 / 0.008 / 0.003 | tie to 2 ms behind (was 1 - 4 ms behind) |

What changed:
1. app.html: the spark on a call wire (the lines between a My Block call and its definition) is drawn at the next screen frame, not
   inside the running block (`GW_PL_DEFER`). Measuring the wire cost 1 - 6 ms in the middle of the first My Block call of every run:
   this was most of the "first green flag" gap. Same sparks (counted: 6 per run both ways).
2. Every My Block call on the page gets its kept call when the green flag is pressed (premake), so no first call looks through the page.
3. Made code is written so the browser prepares it when it is made (functions in brackets), not at first use.
4. In hot loops the sin / cos rounding and "number compared with a typed number" are written in place (no helper call).
5. List positions: when the position is a plain local, one check (`k>>>0===k && k<length`) says "whole number inside the list" and
   the item is read or replaced straight; anything else takes the full rule (`GW_LIST_POS`). "replace item i with (item i ...)" reads
   the item once the position is known (`GW_LIST_SAMEPOS`). Read + replace loop: 7.7 -> 5.3 ms per 800,000.

Honest notes:
- Not beaten yet: (a) a My Block call that cannot be written in place, about 1 millionth of a second each against almost nothing;
  (b) read + replace on lists and the first green flag on a fresh page are ties or up to 1 - 2 ms behind, at a clock that steps in 1 ms.
- The owner's margin wish (2.5 - 3 ms ahead on every benchmark): reached on count, maths, lists, pen, text and list adding; if / compare
  is 2 ms ahead; the ties above are not there.
- Same answers: the whole referee / zoo / move list gives the same counts and lines as stage 2.6 (diffed), callpar 24 / 24, listpar the
  same output as 2.6, exam 53 / 53, pen.sb3 the same 14 pixels. The app tests of section 5 (undo, save, Book, the owner's game) were run
  on 2.7, NOT again on 2.8: run A.sh / B.sh before shipping (app.html changed by 6 lines, the spark).
- `tools/gwt/coldrun.js project.sb3` prints, for the first green flags of a page, each hot loop's time and every engine helper call over 0.15 ms.


## Table 9 - 1 Dec 2026 ~01:30 US Eastern, G-Warp stage 2.9 (owner: "fix all the Episode 5 bugs, then test and benchmark again"). In work/ (app.html + gw-fast.js), NOT on the PC or the website yet.

Same-run race, `tools/tw/fair2x.js` (TurboWarp, G-Warp 2.9 and the build from before these fixes take turns in ONE run, 7 runs, middle value,
Turbo off, 30 FPS). Seconds, lower is better.

| Test (bench40) | TurboWarp | G-Warp 2.9 | G-Warp before the fixes |
|---|---|---|---|
| Maths | 0.077 | 0.073 | 0.080 |
| Lists | 0.038 | 0.023 | 0.031 |
| If / compare | 0.010 | 0.007 | 0.011 |
| Pen | 0.035 | 0.031 | 0.035 |
| Text | 0.037 | 0.020 | 0.031 |

Two plain fair2 rounds (9 runs) on 2.9 before that: count / maths / lists / if / text G-Warp; pen TurboWarp both times (0.019 vs 0.022 / 0.023)
and lists a tie once (0.024 / 0.024). The same-run race above and a pen-only test (pen40: 0.015 / 0.013 / 0.013 vs TurboWarp 0.016) say
noise, not the fixes: 2.9 is ahead of the old build on every row. This machine swings 30 % between rounds.

Fresh page, first green flag (bench.sb3, 7 runs): TurboWarp 0.000 / 0.005 / 0.002 / 0.001 / 0.009 / 0.002, G-Warp 0.001 / 0.007 / 0.004 / 0.002 /
0.008 / 0.003 (count / maths / lists / if / pen / text); plain loops 117 million vs 16.7 million; clones 88 vs 90 frames. The old build in its own
run: the same shape (lists 0.006). Still TurboWarp's, as in Table 8.
My Block calls (calls10, 7 runs): no inputs tie, 2 inputs 0.001 vs 0.000 (old build 0.002), plain tie. Lists alone: adding G-Warp, read + replace
TurboWarp by about 1 ms (as in Table 8).

What changed (Episode 5 bugs):
1. My Blocks inside each other: no 128 limit (Scratch has none). The step-by-step runner keeps calls in a list, so 200,000 deep works
   (0.8 s; real Scratch 0.3 s). Made code goes no deeper than 120 calls (deeper, the step-by-step runner takes over; made code would run
   out of JavaScript stack). A memory guard stays at 1,000,000 frames (`GW_CALL_DEPTH_MAX`), with a message.
2. Only the innermost My Block's inputs count, like Scratch (scratch-vm #1729). The old search went through every frame for every variable:
   20,000 deep took minutes. Same answers on every referee / zoo test (line by line).
3. "Is warp on" is kept per My Block frame (`wIn`), the frame pruning no longer copies the stack per frame.
4. "When key pressed" works before the green flag and after Stop, like Scratch / TurboWarp (`GW_KEYS_IDLE`). Not while paused, not with
   Ctrl / Cmd / Alt while stopped (the app's shortcuts), not while typing in a box.
5. Lists stop at 200,000 items in fast and normal code (from earlier today); the "list is full" message and the List Hoarder trophy now come
   at exactly 200,000 (they waited for "more than 200,000", which can no longer happen).
6. The trophy card sits at the bottom left of the code area (it covered the sprite list); on phones it spans the width.
7. Ctrl+O after Ctrl+S: NOT an app bug. Checked: the app opened its file window every time, with the user's key press still active. The test
   helper turned file-window catching on per call and lost the race about half the time; tools/gwt/h.js now catches all the time
   (8 / 8 and 5 / 5 after the change).

Tests on 2.9: A.sh / B.sh / D.sh (undo, save / reopen, Book, thin menus, grab, drag, the owner's game: all OK), C2.sh (every referee count as
before, zoo lines identical to the old build, move 16 / 16, exam 53 / 53, callpar 24 / 24, listpar 30 / 32 as before), final.sh identical to
stage 2.6, pen.sb3 the same 14 pixels, ep5.js all pass (A 500,000, B 200,000, C same as Scratch after reopen, D 20,000), rec.js
(200,000 deep: 200,000; endless warp and not-warp: stopped by the guard with the message, 60 FPS, Stop works), keys2.js (Ctrl+C, Pause,
typing: no start). New tests: tools/gwt/mkep5.py, mkep5rec.py, tools/gwt/ep5/*.js, tools/tw/fair2x.js.

## Table 10 - 1 Dec 2026 ~05:00 US Eastern, G-Warp stage 3.0 (owner: "make sure all is done and make a newer version that beats them"). In work/ (app.html + gw-fast.js), NOT on the PC or the website yet.

Same-run race, `tools/tw/fair2x.js` (TurboWarp, G-Warp 3.0 and G-Warp 2.9 take turns in ONE run, 7 runs, middle value, Turbo off, 30 FPS).
Seconds, lower is better.

| Test (bench40) | TurboWarp | G-Warp 3.0 | G-Warp 2.9 |
|---|---|---|---|
| Count loop | 0.010 | 0.006 | 0.010 |
| Maths | 0.148 | 0.093 | 0.098 |
| Lists | 0.048 | 0.021 | 0.031 |
| If / compare | 0.013 | 0.009 | 0.010 |
| Pen | 0.054 | 0.035 | 0.038 |
| Text | 0.057 | 0.023 | 0.026 |

A 3-run round just before it was noisy (pen TurboWarp 0.036 vs 0.043, with 2.9 at 0.076; lists 0.048 / 0.048). The machine was slow in both
rounds (TurboWarp maths 0.135 to 0.148, it was 0.077 in Table 9), so compare inside a row, not with older tables.

GTA ONLINE (someone else's project from the owner's download, never committed), `ref/fps_tw.js` with key taps, 12 s, TurboWarp packaged
against the G-Warp editor:

| | TurboWarp | G-Warp 2.9 + pen and x/y as made code (earlier today) | G-Warp 3.0 |
|---|---|---|---|
| Steps per second | 14.9 to 17.2 | 5.8 | 6.1 to 6.5 |
| Script time per step | 7.7 to 9.5 ms | 63 to 70 ms | 53 to 58 ms |
| Pen blocks run in 3 s | - | 44,511 | 174,670 |

The last row is the real news: 3.0 draws about 4 times as much per second, because the game's 3D points now change (bug 1 below). Before,
G-Warp skipped most of the work, so its old numbers were not a fair race. TurboWarp still leads this game by about 2.5 times; what is left:
pen drawing on a 2D canvas (TurboWarp: WebGL), the code-area power lines and sparks (style + layout about 25 % of the page's time while
running), and many small My Block calls with loops.

What changed:
1. Scratch parity bug, found in GTA ONLINE: a variable with the same name as an input of the My Block it sits in. "Set P1 (x1) (y1) (z1)"
   does "set [x1] to (x1)". Real Scratch sets the variable; G-Warp set the input (and a variable block "x1" read the input), so the game's
   3D points never changed - except inside hot loops, where the in-place calls already did it right. Now variable blocks (read, set,
   change; made code and the step-by-step runner) never land on an input: `GW9.scopedValue` / `setScopedValue` take `vonly`,
   `G9.varHome` is variables only. G-Warp's own "typed name in a box" (not in .sb3 projects) still finds inputs, as before.
   Test: tools/gwt/mkshadow.py -> shadow.sb3: 16 / 16 same as Scratch (2.9: 9 / 16).
2. Speed: small My Blocks are written in place outside hot loops too (`leafCall`): only when their inside is set / change / move / pen /
   list blocks, ifs and other such My Blocks (no loop, pause, stop or other block). Inputs are worked out once, in order, before the inside,
   like a real call. Used while nobody typed and the code area is the one it was made from; else the real call. Off: `GW_FAST_LEAF = false`.
   Test: tools/gwt/mkleaf.py -> leaf.sb3: 30 / 30 same as Scratch (swap through inputs, same input name inside and outside, ifs, lists,
   moves, empty inputs, a stop inside and a block that calls itself stay real calls).
3. Speed: the inputs of a My Block call are worked out by made code and handed over (`rt.cok` + `rt.callA`, up to 16 inputs), not by the
   block evaluator. Off: `GW_FAST_CALLARGS = false`.
4. Speed: where a variable lives is remembered per sprite (it was per call frame: one new object for every call).
5. Speed: "contains" is made code; typed text in "set" (.sb3 projects) is made code.
6. Speed: the running-block dot layer is kept, not searched for 20 times a second (the search walked the whole code area); the list boxes on
   the stage are kept in a set (each list change searched the whole page).

Checked again from the Episodes 1-4 list (fixed in v15.70.11): 2,500 variables open in 1.1 s; tan 90 / 270 / -90 = Infinity / -Infinity /
-Infinity; sqrt 2 = 1.4142135623730951; log 1000 = 2.9999999999999996; Ctrl+S makes one file; t_paint.js (bitmap costume grows, a painted
new sprite is 300 x 100 not a dot, backdrop not zoomed): all still right.

PenguinMod: not raced yet. It is a TurboWarp fork (PenguinMod-Vm); its packager turns "dangerous optimizations" on by default. The
PenguinMod-packaged bench files are in the owner's Downloads folder, waiting for him to copy them into the G-Warp Desktop folder.

Tests on 3.0: A.sh / B.sh / D.sh all OK (t_par 0 / 53, t_par2 0 / 28, thin menus 14 / 14, snap 7 / 7, grab, undo, Book 10 / 10, t_book and
t_save on the whole zoo and the owner's game, t_undob all OK); referee par 58 / 60 (the random glide), par2 40 / 40, probe 72 / 72, mini 22 / 22,
nat 15 / 15, join 19 / 19, stop 17 / 17, ep 19 / 19, par3 157 / 159, par4 the same 4 lines as before; zoo lines identical to the base build;
move 16 / 16; cmpmv and pen.sb3 the same as before; exam 53 / 53; callpar 24 / 24; listpar 30 / 32 as before; shadow 16 / 16; leaf 30 / 30;
ep5.js all pass (A 500,000, B 200,000, C same after reopen, D 20,000), rec.js, keys.js (fresh / after flag / after Stop: 5 / 5 / 5).
New tests: tools/gwt/mkshadow.py, mkleaf.py, tools/gwt/gta/ (probes; the GTA file itself is never committed).
Fresh page, first green flag (bench.sb3, fair.js, 7 runs, middle value): count 0.001 / 0.001, maths TurboWarp 0.006 vs 0.008, lists 0.003 vs
0.005, if 0.002 / 0.002, pen G-Warp 0.008 vs 0.012, text TurboWarp 0.002 vs 0.005; clones G-Warp 81 vs 77 frames. Still TurboWarp's by 1 - 3 ms
on a cold page (as in Tables 8 and 9). The plain-loops row read 99 million (G-Warp) vs 15 million (TurboWarp) this time, the other way round
from Table 9 (16.7 vs 117 million): TurboWarp's own number fell 8 times, so this row needs a re-check before anyone quotes it.
