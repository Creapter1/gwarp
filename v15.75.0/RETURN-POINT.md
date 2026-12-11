# Return point v15.75.0

- Saved from: main at commit d3ba704 (2026-12-10)
- What it is: Merge pull request #41 from Creapter1/claude/v1575-1210

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### v15.75.0: more like Scratch, smoother big projects, faster lists and My Blocks (4f5726b, 2026-12-10)

- Compatibility: exact Scratch numbers for move/turn/bounce/distance/trig (checked against scratch-vm, 622 answers), say/think number format, 1/0 in wait/volume/glide/costume, touching color ignores fully ghosted sprites, PenguinMod switch/case and custom reporter blocks (load, run, save).
- Big projects: effect copies capped (250 sprites with colour effects: ~1.7 GB -> under 100 MB, frame JS ~3x faster), huge SVG costumes open as one object, giant-picture restore points in the background, faster costume edge check, broadcast lookup 4-5x faster (same order), gw-perf.js add-ons get the build's ?v= tag.
- Speed: list position checks inline, typed My Block parameters, plain-function warp My Blocks that still pause every 500 ms, less work per step.
- UI: phone layout (stage under the code), Tutorials in More > Help & info, empty code area hint, browser Settings without desktop-only rows and restart prompt, G menus open on click/tap, Quit only on desktop, wording fixes.
- Website: Cycles Raytracer numbers from today's rerun (ZapWarp ~50 s, TurboWarp ~117 s), stale 'next update' labels removed (Unverified label and multi-core are out), changelog entry.

Tests: regression = base (t_b 27/0, loop2 42/42, abc3 36/0, motifs, themes 16/16, fit 131/0, cycles 83/83 83/83 58/60 157/159 68/72, t_mon); t_ux 27/0, t_compat 57/0 (also on this build), t_speed 57/0, t_bigproj 16/0, t_songvar 23/23, t_rename 17/0, t_lists 10/0, t_polish 25/0, t_app2 32/0 (also on this build); site check ALL PASSED.


### Merge pull request #41 from Creapter1/claude/v1575-1210 (d3ba704, 2026-12-10)

v15.75.0: more like Scratch, smoother big projects
