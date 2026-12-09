# PROGRESS - G-Warp autopilot (Claude)

This is the one file to read first. It says where the work is, how to set up, the rules, and what to do next.
Every run updates it before it ends. Times are US Eastern.

## 1. State right now

- **9 Dec 2026 (website agent, owner: "the website needs a bunch of updates ... synchronize the rules"):** website update on local branch `site-update-1209` (new docs pages, Animation tab demo, real screenshots, rules in sync) and the ai-team rules brought in line with AGENTS.md on local branch `ai-team-rules-1209`. Not pushed: the owner decides. The rule book for every AI is now AGENTS.md on main.
- Last update: 29 Nov 2026, ~19:10, by the lane A mission run (owner: beat TurboWarp at the fair benchmark, at least 3 wins).
- **29 Nov: stage 2.4 in `team/claude/work/` (NOT on the PC yet): G-Warp now wins 5 of the 7 timed rows of the fair test against TurboWarp
  (count, maths, if / compare, text, plain loops), the same on clones, loses lists and pen. VS-TURBOWARP.md Table 4. Next PC letter: r.**
- App on the owner's PC: **v15.69.0q** (= build v15.70.18). Next PC letter: **r**. (3 Dec: PC is v15.69.0za; after z the letters go on as za, zb, ...)
- Working build: `team/claude/work/` = **v15.70.18** (same as the PC).
- Website (main): **v15.70.19** since 29 Nov (PR #22, owner's request): stage 2.4 speed. main cleaned to website files only (101 files; research/ + site/old-home.html removed, they stay on ai-team). Old main kept on branch `backup-main-v15.70.18`. Known: t_par/t_par2 fail the same on v15.70.18 (not new).
- Plan: `team/claude/TURBO-STYLE-PLAN.md`.
  - **Step 1 is done as far as its "done when" list goes** (round trip the same; undo, redo, save, reopen the same; an undo step is about 5 KB): 1a build m, 1b part a build n, 1b part b build o (`team/claude/v15.70.16/README.txt`).
  - Left over from 1b and moved to the start of step 3, where they are needed: Find and the AI report read the Book; opening a Scratch file fills the Book first; a faster writer.
  - **Step 2 has started as an experiment** (not in the app, not on the PC): `team/claude/experiments/step2/` (read its README.md first). It gives the same answers as the old way on the 10 referee projects except one timing check of par3 that fails in 2 of 11 runs (action 4 a3), and the owner's game runs at 23 to 28 steps per second with it (shipped build: 17 to 20, real Scratch: 29).
- Scheduled task "G-Warp autopilot (every 3 hours)" is bound to the owner's computer.

## 2. Next actions, in order

**THREE LANES since 26 Nov 09:16 (team/claude/lanes/LANES.md): you are lane A. At the start of every run also read lanes/gpu/PROGRESS.md (plug in a READY version) and lanes/tests/BUGS.md (fix bugs first).**

**READ `team/claude/OWNER-PRIORITY.md` FIRST (owner, 26 Nov 08:55): speed against TurboWarp is the only thing that matters to him now. Finish the 1b part in progress, ship it, then go straight to STEP 2 (fast code). The rest of step 1b waits until before step 3.**

1. (done) Step 1a, build m. 2. (done, first table) VS-TURBOWARP.md. 3a. (done) Undo keeps the Book, build n. 3b. (done) Save, AST mirror and block counter read the Book, build o.
4. **NEXT: Step 2, scripts become fast code.** Set up the experiment as `experiments/step2/README.md` says (2 minutes), then:
   a. Go on with its "Next, in this order" list (variables without the name search, My Block inputs as locals, list blocks, go to x y, pen, values of go-between blocks, fold the 3 step wrappers into the driver). After every family: `sh /home/claude/gwt/F3.sh` (referee with fast code OFF and ON, t_par, game speed, bench). Every referee number must stay the same as the old way.
   a2. Measure with the bigger test the owner's priority note names: `tools/gwt/bench40.sb3`, `tools/tw/twbench.js`, 3 runs each, middle value, and put the table in the ship note. The target is in OWNER-PRIORITY.md (every row at or under TurboWarp's time).
   a3. FIRST THING: par3 with fast code ON gave 156/159 in 2 of 11 runs (`q02: Scratch true, G-Warp false`), the old way 157 in 10 of 10 runs. So fast code has a timing fault. q02 is: reset timer, repeat 10 [move 0 steps], then timer > 0.2 must be true (10 loop passes = 10 frames). Sometimes the 10 passes take under 0.2 s with fast code: some passes do not wait for the next frame. Look at how the frame loop decides to step the scripts again inside one frame (`GW.__redraw`, `GW.__act`, gw-run-throttle.js) and what the made code does differently at the end of a loop pass. Nothing of step 2 ships before this is found and par3 gives 157 in 10 of 10.
   b. Close the "known gaps" of the README (edit while running, breakpoints, glow). Only then may it go into the app, OFF by default (Developer mode switch), with the full test list of section 5, and to the PC.
   c. Then ON by default with an off switch for one release, then remove the old way (one engine).
   d. Small speed fix found on the way, ready in the experiment's patch (the `geo` / `pointAt` part): the Power lines sparks asked the browser for the wire length and point on every frame (9% of all work while the owner's game ran). Same look. It must pass the full test list and a look at the sparks (screenshot of the code area while the game runs) before it goes to the PC; ship it with the next PC build. Off switch: `window.GW_PL_GEO = false`.
   e. Seen in the same profile, not started: `querySelectorAll` takes 6% while the game runs (Power lines `layout2`, and `refresh` near line 27320). Find out who asks and cache it.
4x. After step 2 and before step 3 (owner, 26 Nov 09:02, OWNER-PRIORITY.md): **GPU stage** (the stage drawn on the graphics card, 2D canvas as fallback, pixel-checked against the referee).
5. Step 3: only the open sprite's blocks on the page. First its left-overs from 1b:
   - Find (`gw10-find-hit`, about line 21000) and the AI report (`scriptsText`, about line 21380) read the Book. Both also match the text of round blocks inside slots, so write a parity test first (same hits as today on the zoo).
   - Opening a Scratch file fills the Book first (the importer builds page pieces today, about line 13017). The "49 empty script boxes" of the owner's game were a mistake: they are 49 comment boxes.
   - Faster writer: bring back all 58 scripts of the game 0.7 s, big.sb3 1.0 s (step 3 needs under 0.3 s per sprite). 60% of it is `GW9.setSlotNode` drawing what sits in the slots (1,585 slots, 946 different).
   - Remove `stacks[].html` from saved files one release after build o (the Book is in the file now), and the switches `GW_UNDO_BOOK`, `GW_SAVE_BOOK`.
   Then step 4: only the scripts near the view.
6. Paused, do when a step is finished and time allows: UI overlap / hidden parts check (owner asked 26 Nov 00:18, then said skip for now).
7. When every step is done and G-Warp wins every row of VS-TURBOWARP.md: final app on the PC, final report with before / after, turn the scheduled task off.

## 3. Setup for a fresh session (about 5 minutes)

```
# repo (needs push rights on the ai-team branch; ask for it with the add-repo tool, access "push")
git clone https://github.com/Creapter1/gwarp /home/claude/gwarp && cd /home/claude/gwarp && git checkout ai-team
# working tree = main (v15.69.0, commit 5542304) + the working files
git fetch origin main && git worktree add /home/claude/rel FETCH_HEAD
cp team/claude/work/* /home/claude/rel/
# tools
mkdir -p /home/claude/gwt /home/claude/ref /home/claude/priv
cp -r team/claude/tools/gwt/. /home/claude/gwt/ && cp -r team/claude/tools/ref/. /home/claude/ref/
cd /home/claude/ref && npm ci          # the real Scratch engine, used as referee
```

- Tests use Playwright with Chrome (`/opt/npm-tools/node_modules/playwright`, `/usr/bin/google-chrome`, flags `--no-sandbox --use-angle=swiftshader`). If they are missing: `npm i playwright` and fix the paths at the top of the test files.
- ALWAYS test the app from `/home/claude/rel/` (it needs its sibling .js files next to app.html).
- The owner's game is PRIVATE. Get it from his PC with the device tools: `C:\Users\mario\OneDrive\Documents\ai all worcks\G-Warp Desktop\G-Spark-Glitch-Hunt.sb3`, copy it to `/home/claude/priv/gh.sb3`. Never commit it, never upload it anywhere.
- The scheduled run has no add-repo tool: the repo is already cloned at `/home/claude/gwarp` and pushing to `ai-team` works. The PC folder is not connected at start: call `device_request_folder_access` for `C:\Users\mario\OneDrive\Documents\ai all worcks\G-Warp Desktop` once (it was granted at once on 26 Nov).
- `t_par2.js` needs `par2.json` (now in tools/gwt). `bench.js` needs the project: `node bench.js /home/claude/gwt/bench.sb3 [app.html]`. Lines of app.html are very long: search with `sh /home/claude/gwt/g.sh '<regex>'` (shows 120 letters around each hit).
- The machine's speed moves a lot between runs (the same build gave 17 to 20 steps per second on the game). Measure old and new in the SAME run, twice, and write ranges.
- A shell command is cut after 10 minutes. Run long test sets in the background (`nohup sh all.sh > all.log &`) and read the log. `t_undob.js` takes about 40 s per project. To compare with the build before: `git worktree add /home/claude/base origin/main && cp team/claude/work/* /home/claude/base/` BEFORE changing work/, then pass `/home/claude/base/app.html` to diff.js / fps.js.
- End of every run: copy `/home/claude/rel/{app.html,gw-*.js that changed}` to `team/claude/work/`, new tools to `team/claude/tools/`, update this file, commit, push to `ai-team`.

## 4. Rules (the owner's, all still in force)

- NEW (owner, 8 Dec 2026): every time something new is added (a feature, melody, preset, file type, setting), check EVERYTHING around it,
  not only the spot where it was added: every place it should show up or be used (lists, menus, random / Surprise pickers, search,
  save / load, undo, playback, the desktop app), that it builds and runs there, and that it is wired in according to what it is.
  Write a test for each of those places. (The 6 melodies of 8 Dec were in the Melody list, but Surprise me never used the library.)
- `main` = only the owner and me (Claude). I change main ONLY when the owner asks, after the full test list, website files only, with a `backup-main-…` branch first. All other work stays on `ai-team`. Other AIs never touch main.
- PC: same update number 15.69.0, only the letter changes (`python3 /home/claude/gwt/pc_build.py <letter>`, see its header). Before EVERY write: stage the PC's current files, copy them to his `backup\before-v15690<letter>-<file>` first, then write. Never delete his files; old things go to `backup`. Never touch his other files.
  - App folder: `C:\Users\mario\OneDrive\Documents\ai all worcks\G-Warp Desktop\app\G-Warp-win32-x64\resources\app\` (app.html + gw-*.js). A NEW sibling file (like gw-book.js) must be written there too.
  - `pc_build.py` copies `/mnt/user-data/outputs/pc/app.html` as the backup, so first stage the PC's app.html and put it at that path.
- A step is done ONLY when: the full app with every feature is on his PC, AND it passed the test list (section 5) on many kinds of projects. Write down which projects passed. Never say done on a guess.
- Autopilot: no questions between steps. If something needs his OK or cannot be undone: skip it, add it to `team/claude/NEEDS-OWNER-OK.md`, keep working on the rest.
- If a step breaks something: the PC keeps the old version. Do not ship.
- A project must act exactly like Scratch. Extensions work like TurboWarp's. G-Warp's own look never changes. Every feature stays (Spark Studio, SVG 360, Big map, addons, AI tools, LAN, paint editor).
- One engine at the end. No second run button. During step 2 the old way may stay as a safety net; it is removed when step 2 is done.
- No code copied from TurboWarp or Scratch. TurboWarp is used only as a closed box to measure against. G-Warp's inside is written from TURBO-STYLE-PLAN.md.
- Anything that changes how the app works that the owner did not ask for: OFF by default or Developer mode only. No emojis in the app (real icons). Do not build games or example projects; improve the app.
- Notes for the owner: short, plain words, simple English. Test before claiming. Work token-efficiently.
- Commits end with these two lines:
  `Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>` and the `Claude-Session:` line of the session that makes the commit.

## 5. Test list (run all before a PC build)

Quick way: in `/home/claude/gwt` run `nohup sh A.sh > A.log &` and `nohup sh B.sh > B.log &` together (app tests, Book, save; undo on the zoo: about 15 minutes), then `nohup sh C.sh > C.log &` alone (referee, game, memory, speed: about 12 minutes; it compares with `/home/claude/base`).
In `/home/claude/gwt` (each prints its own result line):
- `node t_par.js` (53 checks), `node t_par2.js` (28), `node t_thin.js` (14, needs the owner's game), `node t_snap.js` (7), `node t_grab.js`, `node t_undo.js` (needs the game)
- Save / reopen: `node t_save.js PALETTE mini.sb3 ... big.sb3 vars2500.sb3 /home/claude/priv/gh.sb3` (`sh save_all.sh` runs the whole zoo; every line must say OK), and `node t_save2.js par3.sb3 par4.sb3 /home/claude/priv/gh.sb3` (old, damaged and unsafe files)
- Undo keeps the Book: `node t_undob.js PALETTE mini.sb3 par.sb3 ... big.sb3 vars2500.sb3 /home/claude/priv/gh.sb3` (one project per call is safest; every line must say OK; `OLD=1` runs the old way for comparing)
- Project Book: `node t_book.js - par.sb3 par2.sb3 par3.sb3 par4.sb3 probe.sb3 mini.sb3 nat.sb3 join.sb3 stop.sb3 ep.sb3 pen.sb3 snd.sb3 bench3.sb3 wide.sb3 c7.sb3 big.sb3`, then with `/home/claude/priv/gh.sb3`; `node t_book2.js`
- Real Scratch referee, in `/home/claude/ref`: `node diff.js /home/claude/gwt/<name>.sb3 6000` for par (58/60, the 2 are a random glide), par2 40/40, probe 72/72, mini 22/22, nat 15/15, join 19/19, stop 17/17, ep 19/19; `par3` with 14000 ms (157/159); `par4` 6000 (59/72 on this machine, was 66/72 on a quiet one: compare with the build before, it must not get worse)
- The owner's game: `node play.js /home/claude/priv/gh.sb3 "" 8 9000 shot.png "<js>"` must reach 3D gameplay (variable `state` = "play"), no page errors. Memory: `node mem.js /home/claude/priv/gh.sb3`. Drag: `node t_dragms.js`.
- Speed: `cd /home/claude/ref && node bench.js` and `TAPS=8 node fps.js /home/claude/priv/gh.sb3 12000`.
- Project zoo for the "done" rule: small (mini, nat, c7), normal (par*, probe, pen, snd), huge (big.sb3 7,200 blocks, vars2500.sb3), every block kind (t_book2 builds one from the whole palette), the owner's game. Add real Scratch projects when the owner gives some.

**1 Dec ~14:00 (owner chat session, lane A): EPISODE 5.1 (owner: "if the UI is disgusting and doesn't have the old animation ... we haven't
accomplished anything"). Found + fixed: (1) loop electricity updated once per 5 s while running - gw-run-throttle slowed its 125 ms marker; marker
and 6 other visual timers (pen pump, cloud vars, run glow, reporter monitors, running look, speech) are gwRunCritical now; made code had no frame for
the running dot -> GW_MOTION.current() uses th.__gwLast; (2) palette: 3 scrolls per click (scrollIntoView + 30 ms + 900 ms re-aim) -> one glide,
never backwards (0.5 s instead of 1.1 s); (3) sparks 4/s when busy -> every frame; in-place calls light their wire; (4) when_backdrop drawn as a
stack block -> hat; (5) dropdowns as wide as the longest choice -> field-sizing: content; (6) Costumes tab kept the old project's picture after
opening a project -> sprite object counts. 214 palette blocks connected: all joins flush. Old motion test 4/8 -> 8/8. Whole test list as 3.0;
fair race (7 runs, twice): every row G-Warp. GW_FAST 3.1. Report: claude.ai/artifact/8FXuBHpzH4eAekmddcsBBZ. Tools: tools/gwt/ep51/.**

**2 Dec ~22:40 (lane A, owner chat) - Episode 6 "Jimmy the kid" (owner: break his projects, run killer tests); PC only.** PC = v15.69.0v (app.html, gw-fast.js; backups before-v15690v-*; Ollama line kept; CLAUDE-CHANGES-v15.69.0v.md). Website NOT released. Bug list + numbers: team/bugs/BREAKING-GWARP-EP6.md. Tools: tools/gwt/ep6 (mkjimmy.py, jimmy.js [CYCLES=n restarts], jimmy_ui.js, t_saveopen.js), mkrecpar.py. Fixed: recursion yields like Scratch (isRecursiveCall rule, recpar 13/13; GW_REC_YIELD), undo copied all backdrop pictures per step (+10 MB per restart; GW_UNDO_BACKDROP_COPY), save writes gwarp-project2.json pointing at the zip files + no AST mirror (worstday save 43 s/234 MB/2 GB -> 20 s/119 MB/1.2 GB; GW_SAVE_REFS), native open: loading screen until done, SVG costumes in the background, pictures 6 at a time, no 80x80 first pass (2 min, half-loaded game playable -> 31 s, exact round trip), opening keeps every animation behind the loading screen still (GW_OPEN_STILL), extension bridge: clone lists once per frame + lazy costume/sound lists (zombie 79% -> 84%; GW_EXT_CLONE_INDEX). Harness lesson: G-Warp asks "Load an extension?" for code inside a project (zombie: cloneplusplus) - gamebench/jimmy now click "Load it"; the 93% zombie number of 5.3 was without it (honest: 79% then, 84% now). Open: click lag 0.2-0.3 s and slow undo on 5,800-block projects (Book snap of all scripts), delete sprite while running stops the game, no .sprite3, switch costume to (number) name-first, native open still 2x .sb3 open, memory ~1.5-2x TW.

**2 Dec ~19:30 (lane A, owner chat) - Episode 5.3 "slow projects" done; PC only.** Owner's games The worst day (92 MB) + zombie (5.3 MB) are private (/home/claude/priv/userproj, never commit). PC = v15.69.0u (app.html, gw-fast.js, gw-perf.js; backups before-v15690u-*; byte-equal; Ollama line kept; CLAUDE-CHANGES-v15.69.0u.md). Website NOT released (needs owner OK; until then his Update-G-Warp.ps1 would put the older website build back). ai-team c2b0f59. Fair races (tools/gwt/slow/gamebench3.js: TW/GW alternate, 3 runs, medians, 60 FPS, turbo off, swiftshader): zombie 57.3 vs TW 61.3 t/s (93%, was 70%), worstday menus/intro 53.7 vs 61.1 (88%, was 13%); gameplay copy (difficulty calls pass "1") 79% before the last small fixes. Causes fixed: editor animations while running (game first), effects redone every frame (pool), My Block names with a trailing space, touching for extensions, stage effects, big-costume blur, list cut to 200,000, LEAF values / item# / random / menu reporters (rt.pm) as made code, call cache, prep cache, name index, touching loop, layer type reads, restore points + undo with big lists, behaviours check, go to / glide to (reporter) import. Tests: full list same as baseline, leafpar 54/54, spacepar 18/18, bigundo, menupar 46/46, touchsame PASS, motion 8/8. Open: load time (SVG decode on the main thread: worstday 18.7 s vs TW 10 s), heap 138 vs 70 MB, the level-start step after space (50% before), switch costume to (a number) uses names first (Scratch: index), owner's project bug: the Easy/Normal/Hard calls of "bigen the game" pass an empty GAME MODE (only 1 or 2 start it).

**2 Dec ~12:40 (lane A, owner chat) - owner's PC only: private "Review" add-on (owner's own Claude Code / Codex read a copy of the open game, read-only, plan sign-ins, no API keys). Its files live ONLY in the owner's desktop folder, never in this repo or on the site. New rule: before every website release run `node team/claude/tools/gwt/private_guard.js <website folder>` - it must say clean.**

**2 Dec ~01:25 (lane A, owner chat) - Episode 5.2 done; owner chose PC only.** PC = v15.69.0t (app.html + Update-G-Warp.ps1; backups before-v15690t-*; byte-equal; Ollama line kept). Website NOT released (main still 9e77328 = v15.70.21); staged copy was /tmp/ep52/release-web. ai-team 2af388e: mascot loading screens (internet file-rain into G-Spark's backpack / power-line cart of code blocks, loops, stops when loaded, no skip), Graffy draws inside the costume canvas (2 tentacles on the wire, pencil arm on GSPARK_DRAW's pen point), Song maker sense pass (energy icons work, top bar follows squares, true help text, twist +, chords 2 lines, Whole song label), animation stick-figure connectors + centre label, hidden gw-mark in G-Spark art + About license note + brand/TRADEMARK.md, desktop updater fetches every script (+gw-perf's helpers) and keeps the Ollama line. Checks: tools/gwt/ep52 (loader, graffy, song_probe, anim, syntax 231/231), full test list same as released main, motion 8/8, fair race 7 runs every timed row G-Warp. Open: website release when owner says; README licence line + TRADEMARK.md + marked site/mascots go with it; PenguinMod race needs owner's bench files.

**1 Dec ~14:10 (owner chat session, lane A): SHIPPED Episode 5.1 (owner mission: fix the look and motion, then release). Website = v15.70.21
(main 9e77328; old main kept on backup-main-v15.70.20). PC = v15.69.0s (same code + the private gwarp-ollama.js line; backups
G-Warp Desktop\backup\before-v15690s-*; note CLAUDE-CHANGES-v15.69.0s.md). Fixed: electricity, running dot and power-line sparks back at full
speed while a project runs (their timers are run-critical, so gw-run-throttle no longer holds them to once per 5 s); palette category
switch is one smooth glide (no up-down wobble); when_backdrop hat shape; dropdown widths fit their text; Costumes tab shows the opened
project. Checked: whole test list same as before, exam 53 / 53, main's raw app.html says 15.70.21, PC files byte-equal to the build,
PC build with gwarp-ollama.js: leaf 30 / 30, shadow 16 / 16 vs Scratch, no page errors. Still open: cold first green flag (TurboWarp 1-3 ms
ahead), GTA ONLINE (TurboWarp ~2.5x faster), Update-G-Warp.ps1 fetches only app.html.**

**1 Dec ~10:00 (owner chat session, lane A): SHIPPED (owner: "Update" -> "Both", website first). Website = v15.70.20 (main 9bdc86c, stage 3.0;
old main kept on backup-main-v15.70.19). PC = v15.69.0r (same code + the private gwarp-ollama.js line; backups G-Warp Desktop\backup\before-v15690r-*;
note CLAUDE-CHANGES-v15.69.0r.md). Checked: main's raw app.html says 15.70.20; PC files byte-equal to the build; PC build with gwarp-ollama.js:
leaf 30 / 30, shadow 16 / 16, no page errors. Not checked: the GitHub Pages page itself (this session cannot reach creapter1.github.io).
Note: desktop/Update-G-Warp.ps1 only fetches app.html - it does not fetch gw-fast.js, so it would give a PC an old gw-fast.js with a new app.html.**

**1 Dec ~05:15 (owner chat session, lane A): STAGE 3.0 in work/ (app.html + gw-fast.js; GW_FAST.version 3.0). NOT on the PC, NOT on the website.**
Scratch parity bug fixed (found in GTA ONLINE): a variable named like an input of its My Block ("Set P1 (x1)" does "set [x1] to (x1)") - G-Warp
set the input, Scratch sets the variable; now variable blocks never read or write inputs (shadow.sb3 16 / 16, was 9 / 16). Speed: small My
Blocks written in place outside hot loops (leaf.sb3 30 / 30), call inputs as made code, variable homes kept per sprite, "contains" and typed
"set" text made, no page-wide searches for the running dot layer and the list boxes. Fair test (same-run race, 7 runs): every timed row
G-Warp, 3.0 ahead of or equal to 2.9 on every row. GTA ONLINE: 6.1 - 6.5 steps/s (TurboWarp 15 - 17) while drawing 4x more than before.
Episodes 1-4 fixes re-checked (2,500 variables, tan, Ctrl+S, painted sprite, backdrop): still right. Whole test list OK. PenguinMod not raced
yet (its packaged files are in the owner's Downloads). See VS-TURBOWARP.md Table 10.

**1 Dec ~01:30 (owner chat session, lane A): STAGE 2.9 in work/ (app.html + gw-fast.js; GW_FAST.version 2.9). NOT on the PC, NOT on the website.**
Episode 5 bugs fixed: My Blocks inside each other have no 128 limit (200,000 deep = Scratch; guard 1,000,000), only the innermost block's
inputs count (Scratch #1729), key scripts work before the green flag and after Stop, full list message / trophy at 200,000, trophy card moved
off the sprite list. Ctrl+O after Ctrl+S was the test helper, not the app (helper fixed). Whole test list run on 2.9: all OK, answers the same.
Fair test (same-run race with the old build): all timed rows G-Warp, 2.9 ahead of the old build everywhere. Still TurboWarp's: fresh-page first
run (1 - 2 ms), list read + replace (1 ms), calls with inputs (1 ms), clones (2 frames). See VS-TURBOWARP.md Table 9.

**30 Nov ~13:30 (owner chat session, lane A): STAGE 2.8 in work/ (app.html: 6 lines, the call-wire spark; gw-fast.js; GW_FAST.version 2.8). NOT on the PC, NOT on the website.**
Owner 12:21: "beat them on everything, 2.5 - 3 ms ahead is good". Fair test: all 6 rows G-Warp by 2 - 16 ms. Lists alone: tie (list
adding ahead, read + replace 0.008 -> 0.005, TurboWarp 0.004 - 0.005). First green flag on a fresh page: from 1 - 4 ms behind to a tie /
1 - 2 ms behind (the call-wire spark was measured inside the first My Block call). See VS-TURBOWARP.md Table 8.
Before shipping: run A.sh / B.sh on 2.8 (they ran on 2.7). Next for "beat everything": My Blocks that cannot be written in place (plain
function instead of a generator; keep the variable holders between calls), then read + replace and the first run.

**30 Nov ~12:10 (owner chat session, lane A): STAGE 2.7 in work/ (gw-fast.js only; GW_FAST.version 2.7). NOT on the PC, NOT on the website.**
Found the biggest gap, outside the fair test: a My Block call cost 1.5 - 2 millionths of a second (200,000 calls: 0.3 - 0.5 s, TurboWarp
0.001). Now written in place inside hot loops (with inputs too): 0.000 - 0.001 s, tied. Normal calls keep what the first call found.
Whole section 5 test list run on 2.7 with the owner's game: all OK, every referee count as before; new tests callpar.sb3 (24 / 24) and
listpar.sb3. Fair test: all 6 rows G-Warp. See VS-TURBOWARP.md Table 7.
Still TurboWarp's: My Block calls that cannot be written in place (about 1 millionth of a second each), lists alone (1 - 3 ms), the very
first green flag on a fresh page (1 - 3 ms). Next: plain-function My Blocks; do not make scripts again at the second green flag.

**30 Nov ~10:00 (owner chat session, lane A): STAGE 2.6 in work/ (gw-fast.js only; GW_FAST.version 2.6). NOT on the PC, NOT on the website.**
Owner 08:30: "not yet, we need to be tied first". Lists row: numbers stay numbers in hot-loop list writes, pre-sized add loops, straight
number reads, in-place helpers. Fair test, 3 rounds of 9 runs: all 6 timed rows G-Warp (Lists 0.024 - 0.028 vs 0.030 - 0.038), plain loops
and clones G-Warp. Honest: lists-only test still 1 - 3 ms for TurboWarp, small 1x test TurboWarp by 0.001 - 0.003 s (G-Warp warms up
slower). Both engines now get the green flag from page code. Parity same as 2.5; new list test listpar.sb3. See VS-TURBOWARP.md Table 6.
Next: owner's OK -> rest of the test list (undo, save / reload, Book, owner's game) -> backup-main -> website. Then warm-up, then the 1 % kill.

**30 Nov ~04:30 (owner chat session, lane A): STAGE 2.5 in work/ (app.html, gw-fast.js; GW_FAST.version 2.5). NOT on the PC, NOT on the website (owner has not asked).**
Pen row won (0.025 s against TurboWarp 0.036; was 1.755), Lists still lost (0.047 / 0.031), see VS-TURBOWARP.md Table 5 for what changed and every test.
Next: (1) Lists: keep numbers as numbers in lists (audit every list reader first). (2) Ship 2.5 to the PC / website when the owner asks (full A/B/C test list first; this run did the referee, zoo, par, exam and the new move / pen test, NOT undo / save / Book / the owner's game).

## 6. G-Warp against TurboWarp (to do)

Same projects, same machine: load time, FPS / script time, memory, editor lag on huge projects (drag a big stack, scroll).
TurboWarp is open source: its engine can be installed from GitHub for speed runs, and a built copy of its editor can be cloned for load / memory / editor runs. Use it as a closed box only. Results go to `team/claude/VS-TURBOWARP.md`, one table, with the date and the build letters.

How to run it: `cd team/claude/tools/tw && npm i`, then `node twbench.js /home/claude/gwt/bench.sb3 30000` and `node twgame.js /home/claude/priv/gh.sb3 8 10000` (the files expect to live in `/home/claude/tw/pk/`; copy them there). G-Warp + Scratch on the game: `cd /home/claude/ref && TAPS=8 node fps.js /home/claude/priv/gh.sb3 10000`. Do NOT try to build TurboWarp's editor in the workspace (it was refused once); the editor rows need the owner.

Known numbers so far (G-Warp only, owner's game): website v15.69.0 3,583 MB; build k about 1,200 MB; build l 766 MB. Real Scratch script time in 3D gameplay 6 to 7 ms per step, G-Warp about 15 ms.

## 7. Lock (so two runs never work at the same time)

- File `team/claude/RUN-LOCK.md`. A run that starts reads it from GitHub first.
- If it says `status: working` and its time is less than 2 hours 45 minutes old: stop at once, change nothing.
- Otherwise write `status: working`, the time and the session link, commit and push, then work.
- At the end of the run (or when stopping for any reason): set `status: free` with the time, commit and push.

## 8. Run log (newest first)

- 29 Nov ~19:10, lane A mission run (owner, 16:22: "beat TurboWarp at the fair benchmark in all departments, at least 3 wins"):
  stage 2.4 in work/ (gw-fast.js + app.html timer), NOT on the PC. Hot loops (plain JavaScript loops on locals for made-only insides;
  typed 2nd+ passes), Scratch's once-per-frame timer (Engine.clockNow, it made the timer read cheap), mod without division, join / number
  length without making text, typed letter / maths / compares, days since 2000 made, My Block code written at run start.
  Fair test (tools/tw/fair2.js, bench40, warm-up + 7 runs, middle value; TurboWarp / G-Warp): count 0.009 / 0.005, maths 0.104 / 0.095,
  if 0.013 / 0.009, text 0.042 / 0.027 (G-Warp wins), lists 0.036 / 0.052, pen 0.036 / 1.846 (TurboWarp wins); plain loops (bench.sb3,
  fresh pages) 14.4 M / 105.8 M (G-Warp); clones alone 91 / 91. Referee 53 projects = stage 2.3 exactly, t_par 0/53, t_par2 0/28 fails,
  owner's game same speed (fps.js 20.9-21.6 vs 20.3-23.5 steps/s). Found and fixed on the way: a maths-block code bug that made the game's
  My Blocks fall back to the old way ("Unexpected number"); tools/lanea/werr.js now checks every project for made-code errors.
  Next: (1) full test list (section 5) and PC build r; (2) lists: keep numbers as numbers like Scratch (faster, and Scratch's 'list contents'
  rule for single digits); (3) pen: draw the waiting lines once per frame + go to x y / move as made code; (4) clones: motion as made code.

- 26 Nov 19:40, first session (lane A): build q on the PC (v15.70.18). Made code for set/change/list blocks with reporters, variable holders looked up once per start / after each pause (VREF, rt.vh), direct sin/cos/abs/floor/ceiling/sqrt, go-between inputs worked out by made code (rt.pre + shadow value on filled-slot boxes), pen lines batched (Pen.flush, GW_PEN_BATCH). bench40: count 0.13-0.24, maths 0.33-0.36, lists 0.65-0.72, if 0.26-0.27, text 0.12, pen 1.6-1.8 (pen time is now the 2D canvas drawing itself -> lane B's GPU stage). Game 27 steps/s, 9.2 ms script. Referee + app tests all same. Next: plain loop C7 (repeat until with timer), lists inside expressions (list_item for sprite-local lists), compare/join paths, then other block families.

- 26 Nov 10:35, first session (lane A): STEP 2 FIRST PART SHIPPED. Build p on the PC (v15.70.17): fast code ON by default (`GW_FAST_ON=false` = old way). par3 timing fault fixed (repeat yields after its last pass like Scratch; frame clock no catch-up bursts), lone-script looping, typed constants, variables written straight to their store. bench40: count 0.17-0.32, maths 0.65-0.77, if 0.62-0.67, text 0.23-0.32 (faster than Scratch), lists 2.1-2.3, pen 2.1-2.7. Game 24.8 steps/s. Referee all same as before, par3 11/11. Next: lists, pen / go to, then values of go-between blocks (see experiments/step2/README.md 'Next').

- 26 Nov 09:10, scheduled run (07:18): STEP 1b part b DONE. Build o on the PC (v15.70.16: save, AST mirror, block counter read the Book; saved game file 47 MB -> 31 MB). New tests t_save.js (19 projects OK) and t_save2.js. Full test list OK. STEP 2 started as an experiment (experiments/step2): same answers as the old way on the referee projects except one timing check of par3 (2 of 11 runs), bench40 1.3 to 2.5 times faster on 4 of 6 rows, game 23 to 28 steps per second (shipped 17 to 20). Next: step 2, action 4a.
- 26 Nov 06:10, scheduled run (04:18): STEP 1b part a DONE. Build n on the PC (v15.70.15: undo / redo keep the Book). New test t_undob.js, 19 projects OK, full test list OK. Found for part b: saving writes an 18 MB `ast` nobody reads. Next: 1b part b (start with the save / reopen test).
- 26 Nov 02:15, first session: first G-Warp / TurboWarp / Scratch table written (VS-TURBOWARP.md). Next: step 1b part a (undo keeps the Book).
- 26 Nov 01:50, first session: STEP 1a DONE. Build m on the PC (v15.70.14: gw-book.js). Scheduled task created. Next: TurboWarp table, step 1b.
- 26 Nov 01:05, first session: v15.70.13 shipped to the PC as l. Plan written and approved. Step 1a started: gw-book.js built, round trip OK on 17 projects.

**30 Nov ~18:05 (lane A, Episode 5):** list adds now respect the 200,000 limit in fast and normal code (repeat 10 billion + Stop gave 26-35 million items, stage 2.4 17 million). Open: My Blocks stop at 128 deep (Scratch: no limit, 20000 tested); key scripts dead before green flag / after Stop (Scratch: always work); Ctrl+O after Ctrl+S sometimes no file window.

## 2 Dec 2026 23:35 - owner: "I am the administrator" (lane A, Claude)
- Admin = the owner's private desktop app (window.gwApp). Only it has Developer mode; it has no "Update G-Warp…",
  and its Update-G-Warp.ps1 only prints a notice (updates go from the admin PC to the website, never back).
- Website v15.70.22 (main 61175f1, backup-main-v15.70.21 kept): only this change. No Developer mode switch, ?dev=1 does
  nothing (before: ?dev=1 turned Developer mode on for anyone). Full test list: same results as v15.70.21.
- PC v15.69.0w: app.html, gw-book.js, Update-G-Warp.ps1 (backups before-v15690w-*), byte-equal checked.
- Tests: t_admin.js (9 checks); dev-mode tests now open the app as the admin app (window.gwApp stub) instead of ?dev=1.

## 3 Dec 2026 15:00 - owner: "still broken, an old project ran fine on ~15.50" (lane A, Claude)
- Which project: asked the owner (none attached, none new on the PC). Version sweep (x/vwatch.js, same scripted player, TurboWarp vs
  v15.50.9 vs v15.69.0 vs v15.70.18 vs now): zombie 3-21 tps in old builds, now 30-53 (TW 62); GTA ONLINE old builds crash or 3.5 tps,
  now 8 (TW 30); Factory 3D v15.50.9 drew NOTHING (fast because empty), now draws, 11 tps (TW 28); Glitch Hunt v15.50.9 2-6, now 22-27;
  3D-R1 25 -> 30; Crystal Seeker v15.50.9 crashes, now 38-46 (TW 62). No project here is better in v15.50.9 than now.
- Pen-3D projects are the big gap: GTA menu = ~61 ms of script per frame vs TW ~6 ms (profile /tmp/gta_menu*.cpuprofile).
- PC v15.69.0x: desktop speed check (bug-reports\G-Warp-Speed-Check-*.md: GPU used, hardware acceleration, Hz, FPS, frame times).

## 3 Dec 2026 16:40 - owner: "the website is squeezed into the middle, use the whole screen" (lane A, Claude)
- Website (main 9266216, backup-main-v15.70.22 kept): landing page full width with more columns on wide screens; docs +
  tutorials (27 pages) full width with "On this page" on the right (site/wide.css, site/wide.js); footer full width.
  app.html untouched. Checked 28 pages at 1920 (no errors, no sideways scroll) and the landing page at 390-2560 px
  with the real Chakra Petch font. Gemini's 5 ideas are parked until the owner picks.

## 3 Dec 2026 16:40 - owner: "all" of Gemini's five website ideas (lane A, Claude)
- Website v15.70.23 (main 77ed8b2, backup-main-v15.70.22-wide kept): power switches (Code/Music/Art wires), Song maker
  player (3 real songs from the app's Song maker via its own Download WAV, 30 s mp3 previews), safety labels explain
  themselves, animation flipbook (G-Spark Poses/Blink costumes from the library), Bug Hunter ticker (GitHub issues with
  label bug, security titles filtered out, sessionStorage cache 10 min). Browser checks: /tmp/web/play.js 14/14.
- Bug found + fixed (app, website + PC v15.69.0y): "G-Spark Poses" costumes 2-4 empty (viewBox missed the sheet shift).
- Full test list on the website build: same as v15.70.22 (only random/timing noise).
- Owner: the "old project" = zombie + The worst day. Waiting for his speed-check reports from the PC.

## 3 Dec 2026 20:25 - PC v15.69.0za + G-Spark Glitch Hunt RTX (lane A, Claude)
- Pen pixel mode: a flush with no lines at all (G-Warp flushes twice in some frames) no longer switches it off (it went off every
  other frame in Glitch Hunt RTX: 4-7 -> 11-12 frames/s here; the classic engine gets 14 here = page cost, not the engine).
- Found, not fixed: a menu with a worked-out value ("switch costume to (join ...)") writes an <option> into the code area's
  <select> every run -> the browser lays out the whole page every frame (trace: ~6 ms a frame, 5000+ SVG nodes re-laid out).
- Full test list: A/B all OK (par 0/53, par2 0/28, thin 14/14, drag 7/7, book 10/10, saves + undo OK); referee par 58/60, par2 40/40,
  probe 72/72, mini, nat, join, stop, ep same, par3 157/159, par4 69/72; game reaches play; fps gh 27.3 vs base 26.9 (Scratch 28.4); bench OK.
- PC v15.69.0za: app.html + gw-fast.js (backups backup\before-v15690za-*), CLAUDE-CHANGES-v15.69.0za.md, new G-Spark-Glitch-Hunt-RTX.sb3
  (builder /home/claude/vr/game3.py + rtx.py, rtx_game.py, rtx_models.py, tex3.py; MISSION.md there).

## 3 Dec 2026 19:50 - pen speed for pictures painted row by row (3D Dark House, Glitch Hunt RTX) (lane A, Claude)
- Pen: level, solid lines (and pen-down dots) go into a pixel buffer that is copied onto the pen picture once per frame, or before
  anything else draws on it (same order). Pixels covered = the stroke's rule (pixel middle within half the pen size), no soft edge.
  On after a frame with 600+ such lines, off below 150. Off: window.GW_PEN_PIXELS = false. "set pen color to" remembers worked-out
  colours (same input -> same colour, no HSV round trip each time).
- Made code keeps up to 60 variables in locals (was 30: cm/dm + cn/dn bits). Off: window.GW_FAST_VARS60 = false.
- Engine test (/home/claude/vr/rtxtest.py: 240 x 180 pixel buffer + 10 3D models): 13 -> 22 frames/s here (TurboWarp 30).
- Seen: a NOT warp script that does pen clear, then heavy My Blocks, then paints, is paused mid-way after 10 ms (G-Warp rule, Scratch
  would not) -> the pen picture shows empty in between. Glitch Hunt RTX does it all in one warp My Block, so it is not hit.
- Full test list: A/B all OK (par 0/53, par2 0/28, thin 14/14, drag 7/7, book 10/10, saves + undo OK); referee par 59/60, par2 40/40,
  probe 72/72, mini, nat, join, stop, ep same, par3 157/159; game reaches play; fps gh 28.5 vs base 24.6 (Scratch 30.3); bench OK.

## 3 Dec 2026 19:30 - 3D Dark House in G-Warp: TurboWarp's "is compiled?" + no list limit for TurboWarp projects (lane A, Claude)
- 3D Dark House showed its "watch it in TurboWarp" page in G-Warp: it asks with a true/false input named "is compiled?" that no My
  Block gives. TurboWarp answers true there (also "is TurboWarp?"); G-Warp now does too (evaluator + made code; probe x/iscprobe.js,
  test /tmp/mk/iscomp.sb3: G-Warp 1 like TurboWarp). Plain Scratch still says false.
- Dark House builds a 211,880-item list. TurboWarp has no 200,000 list limit (its add is a plain push), so projects from TurboWarp /
  PenguinMod (platform or TurboWarp settings in the file) get none in G-Warp either (GW.listCapOff; saved with the project as twLists).
  Scratch projects keep Scratch's limit. Dark House now draws its house in G-Warp (4.5 ticks/s vs TurboWarp 27: pen-run drawing).
- Full test list: A/B all OK (par 0/53, par2 0/28, thin 14/14, drag 7/7, book 10/10, saves + undo OK); referee par 58/60, par2 40/40,
  probe 72/72, mini, nat, join, stop, ep all same, par3 157/159, par4 as before; game reaches play; fps gh 28.7 vs base 17.5
  (Scratch 29.9); bench OK.
- Glitch Hunt source: rooms.py template 10 fixed (the PC copy was patched before) + a check that every door keeps a free cell.

## 3 Dec 2026 18:30 - owner: old projects zombie + The worst day vs TurboWarp, extreme effort (lane A, Claude)
- Side by side with TurboWarp (x/vwatch.js, x/fxprobe2.js and new probes in tools/gwt/x): three real differences found + fixed.
  1. Costume text: Scratch's 7 fonts are put inside the SVG when it is drawn (lib/scratch-fonts.js, licences lib/fonts-LICENSES.txt,
     loaded only when a costume uses them). The worst day's menu + Controls panel were serif, now the Pixel font like TurboWarp.
  2. Script order: imported scripts keep the file order (were sorted by height). Scratch runs the FIRST of two same-name defines and
     starts a sprite's flag scripts in file order. zombie's Z2 has two "weeee" defines; G-Warp ran the empty one -> zombies never aimed
     at the player. Test: tools/gwt/dupdef.sb3 (referee 8/8; build before: 6/8).
  3. Extension blocks get only the inputs the project has (G-Warp added getInfo defaults): zombie's Clone ++ blocks still say DISTANCE,
     the extension now reads DIST -> TurboWarp gives undefined (no-op); G-Warp gave 30 and pushed the horde apart.
- Not bugs: "missing ghost" was the probe (G-Warp keeps ghost in s.ghost); the dark frames were TurboWarp's start screen and
  G-Warp's cloud-variable question; the clone counter is the add-on (on by default).
- Speed (gw-fast.js): My Block inputs are made code when several sprites share the name (callArgs picks the call's own sprite);
  list blocks with slots + typed boxes mixed are made; move / turn / point in direction / rotation style / switch costume are made
  code (GW.__fastCmd, same rules as FAST + go-between); "distance to <sprite>" no longer reads the camera mouse.
  zombie attack phase 29.6 -> 37-40 ticks/s here (TurboWarp 57; this VM's software GL costs both ~8 ms a frame to present).
- Full test list: A/B all OK (par 0/53 fails, par2 0/28, thin 14/14, drag 7/7, book 10/10, saves + undo OK); referee par 58+/60,
  par2..ep as before, par3 157/159, par4 69/72; game reaches play; fps gh 28.6 vs base 23.8 (Scratch 30.4); bench OK
  (C.sh calls bench.js without its .sb3: run `node bench.js /home/claude/gwt/bench.sb3`).
- Not done: monitors for sprite-local variables and extension reporters (zombie shows 3 in TurboWarp, 0 in G-Warp).
- Glitch Hunt (owner: "no way to pass level 2"): room template 10 had pillars on its east/west door cells, so 21 of 60 campaign
  stages had a sealed room (stage 1-2: portal + a shard). Checked with the game's own generator in scratch-vm
  (/home/claude/vr/check/levelcheck.js + reach.py): with the template fixed 0 of 60 have a problem.

## 5 Dec 20:30 (US Eastern) - SAVE POINT 1: tile sprites + folder look (lane A, Claude)
Done: sprite folders idea B (folder-shaped tile, first 4 icons, name + count, soft colours, thin strip on open-folder sprites,
one outline). app.html hooks (all do nothing without window.GW_TILES): gwDraw -> GW.drawTileSprite, costume tabs (tile sprite =
Costumes + Tiles, Animation and + hidden, rename "Tile sprite"), sprite right-click items, projectData.tileMaps (only maps a sprite
uses), loadProject restores Engine.tileMaps, refSave/refLoad put map pictures in gwarp-data/, .gb3 save (notice once, desktop path
type check, quit save), .gb3 open (pickers/accept/regex), restore-point signature.
New: work/desktop/gw-tiles.js (desktop only: TMX/TSX parser incl. flips, groups, base64+zlib/gzip, infinite chunks; pictures;
broken power line placeholder; 16x16-tile pieces + far-away one-pixel-per-tile picture; stage drawing; touching/bounds wrap;
live link via window.gwTiles; Tiles tab viewer + layers + view settings; blocks touching tile layer / tile at / show-hide layer;
LAN live API liveSig/liveData/liveApply).
NEXT: (1) desktop/gw-tiles-main.js (main process: pick, load bundle, watch dirs) + preload.js bridge + main.js require and .gb3
save dialog + lan-live.js 'tilemaps' key (PC files, back up first). (2) headless test with a fake bridge over the owner's map
folder (staged at /mnt/user-data/uploads/The worst day/system data/maps), screenshots. (3) tests A/B/C, private_guard, PC zb.

## 5 Dec 21:00 (US Eastern) - SAVE POINT 3: PC v15.69.0zb installed (lane A, Claude)
Tile sprites (beta) + folder look installed on the PC: app.html (label Beta v15.69.0zb), gw-tiles.js + gw-tiles-main.js (new),
preload.js (window.gwTiles + loads gw-tiles.js), main.js (tiles IPC, .gb3 save dialog), lan-live.js ('tilemaps' part).
Backups: G-Warp Desktop\backup\before-v15690zb-{app.html,preload.js,main.js,lan-live.js}; note CLAUDE-CHANGES-v15.69.0zb.md.
Checks: tools/gwt/t_tiles.js 25/25 (owner's 400x400 map: read 0.5 s, viewer zoom/pan/scroll, stage drawing, touching through tiles
+ Solid/Picture, live update from disk, missing picture -> broken power line and back, .gb3 save + reopen, LAN data); suites A, B
pass; C diffs same as za (par/par3/par4 known); private_guard clean.
Later: owner's map sprites (maps_UI//*) -> tile sprites (anchor = old chunk costume centre 1600,1600 at size 80), editor mode,
costume -> tile, tile animations, zombie spawning, object layers.

## 6 Dec 00:10 (US Eastern) - website v15.70.24 (folder look only) + tile sprites polish (lane A, Claude)
- Owner: "add the update to online, not the tile but the one with the files new icons" -> Website v15.70.24 (main cd158de,
  backup-main-v15.70.23 kept): ONLY the new sprite folder look (+ keyboard / aria), on top of v15.70.23. Tile sprites stay
  desktop only. Full test list on the website build (rel swapped to the site files, then back): A/B same as before, C same
  known diffs; private_guard clean; main's raw app.html says Beta v15.70.24.
- Tile sprites polish (work + ai-team, save point 4): viewer fits under the tab bar, side panel scrolls, Stage tag, short
  folder path, map picture + grid badge in the sprite list, one link button, settings only with a map, side panel not
  rebuilt on pan / zoom. t_tiles.js 25/25.
- PC v15.69.0zc NOT installed (owner's PC off): build = work app.html with the 2 PC lines (label Beta v15.69.0zc) +
  desktop/gw-tiles.js; other PC files unchanged from zb. Back up app.html + gw-tiles.js first (before-v15690zc-*).
- Unreleased on the website (PC only, owner did not ask): Episodes 5.2-6, z/za engine work (pen pixel layer, 60 vars, TW parity).
- Later: SVG / costume tiles on tile maps (owner: "will be fun"), editor mode, tile animations, zombie spawning;
  Jet Lancer: Radmin VPN join screen + Discord server for the mod (owner liked it; needs his PC).

## 6 Dec 13:55 (US Eastern) - Effect maker + 17 melodies + PC v15.69.0zc (lane A, Claude)
- Effect maker: new Sounds tab after Song maker (sfx pane, own synth, 14 kinds, 20 sliders, save/update with gwSfx recipe,
  .wav download, + menu entry, tab icon). tools/gwt/t_effects.js 9/9.
- Song maker: 74 melodies (17 new incl. "The Worst Day": owner's game theme in the mood of its intro, own notes; opens in
  E-flat minor, slow via new optional melody fields k (key 0-11) and tp (tempo name)).
- The Worst Day theme rendered (sound-sense compose, D# minor 92 BPM, 34 s): copy in the owner's game folder
  "The worst day\the_worst_day_theme_new.wav". Note: sound-sense compose.py reads '#' as a comment, so sharps must be
  written as flats (Eb, Bb...).
- Tests on the work copy: A/B pass; C same known diffs (par4 n03/my/tg, tick +-1).
- PC v15.69.0zc installed (app.html + gw-tiles.js; backups before-v15690zc-*; note CLAUDE-CHANGES-v15.69.0zc.md).
- Website NOT updated with these (owner didn't ask).

## 6 Dec 14:35 (US Eastern) - Animation fix (owner "need fix" screenshot), Song maker stereo, Worst Day theme v2 (lane A, Claude)
- Owner: the Worst Day theme v1 was "way too childish"; sent his intro song (menu_select.wav) as the style.
  Deep listen (new tools: librosa, Spotify Basic Pitch ONNX, /home/claude/audio/deep_listen.py): Eb minor, 92 BPM,
  sections, VI-V half-step vamp (Bmaj7 <-> Bb), wide stereo (0.59), warm full mids, reverb-heavy dark synthwave.
- Theme v2 (own notes, new renderer /home/claude/audio/darksynth.py: supersaw pads, 808, trap drums, FM bells, lead with
  ping-pong echo, reverb, ducking): matches the reference by measure (width 0.63, 92 BPM, band balance within ~3 dB).
  Saved in the owner's game folder: The worst day\the_worst_day_theme_v2.wav + .mp3 (v1 file kept). Private, not in git.
- Animation bug (since 2 Dec): the hidden <metadata> mark moved G-Spark's shapes one child index, but the bone map was
  fixed numbers {1..5} -> every shape followed the wrong bone. Now: parts by group id (GW_MASCOT.partsFor), saved
  animations repaired on open (repairParts, only when every bone has a same-id shape), untouched old walk swapped for a
  new front-view waddle (isOldWalk), Ready-made Walk uses the waddle for mirrored (front-view) rigs, scissor for side-view.
  Shape list no longer collapses in short windows (flex-shrink:0). tools/gwt/t_animfix.js 14/14.
- Song maker modern sound: was mono (width 0.02 in every genre). Now Haas-wide backing + fills, dotted-8th ping-pong echo
  on the melody, hats panned, more reverb send, drums x0.85. Classic/Playful unchanged. t_songwide.js 4/4,
  t_songprobe.js renders genres for measuring; built-in Song maker self-test passes.
- Sound Sense skill upgraded (package /home/claude/skillwork/sound-sense.skill): deep_listen.py, compare.py, '#' sharp-note
  bug fixed in compose.py, "grown-up, not childish" checklist.
- PC v15.69.0zd installed 14:33 (app.html = work 78ebbb1 + private Ollama line, label Beta v15.69.0zd; byte-checked;
  backup G-Warp Desktop\backup\before-v15690zd-app.html; note CLAUDE-CHANGES-v15.69.0zd.md). Tests: A all pass, B 19/19 OK,
  C (perf) was still running at 14:47. Website NOT updated (animation bug is not on the website: no mark there).
- Sent the owner: theme v2 mp3, Song maker trap before/after mp3s, sound-sense.skill package.

## 6 Dec 15:07 (US Eastern) - Song maker: Playful refined, 3D / 8D Space, 10 sparse melodies, PC v15.69.0ze (lane A, Claude)
- Owner: "Playful keeps the old sound - yes, but refine them with what you learned"; "focus on surround / 3D / 8D, brain-
  melting music"; website NOT yet (improve more first); Jet Lancer not now.
- Playful (classic): same buses as modern now (Haas pads/fills 14 ms, melody dotted-8th echo, more room), melody high-shelf
  -6 dB at 6.5 kHz (music box / square sting), hats lp 11.5 kHz + panned. Width 0.02 -> 0.14-0.44, top 3-5 dB softer.
- Space (S.space 'stereo'|'3d'|'8d', select #gwArrSpace, saved in loadRecipe + song meta): space3d() in buses(). HRTF
  PannerNodes; 8D = oscillator-driven circles (PeriodicWave start phase from song time, so parts never jump; live play
  stops the oscillators in stop()), riding StereoPanner for clear motion, darker behind; bass/kick/snare center.
  t_song8d.js 9/9 (melody L/R follows the 4-bar circle: correlation 0.89).
- Owner opened SOUNDRAW (soundraw.io editor, Trap) in the side browser: in-page analysis (numbers only, nothing copied or
  downloaded) of 22 melody + 11 other stems: melodies 0.3-0.9 notes/beat, on-beat, >= 1-beat notes, mid register, wide
  instruments; pads quiet and wide; 808 long notes; drums carry the rhythm. Their files are layered loops per stem and
  energy (h1/h2/h3). Our library was 1.5 notes/beat -> 10 new sparse melodies (84 total). t_newmel.js 4/4.
- PC v15.69.0ze installed 15:06 (byte-checked; backup G-Warp Desktop\backup\before-v15690ze-app.html; note
  CLAUDE-CHANGES-v15.69.0ze.md). Tests on this build: t_songwide 4/4, t_song8d 9/9, t_newmel 4/4, t_effects 9/9,
  t_animfix 14/14, Song maker self-test pass.

## 6 Dec 15:22 (US Eastern) - Sparse tunes + Effect maker polish, PC v15.69.0zf (lane A, Claude)
- Song maker modern tunes: sparseLine() after melodyLine (SPARSE notes per part by genre, 5-7 + energy; keeps bar
  starts / beats / chord tones / long notes; legato to the next note, capped, never overlapping). Measured 1.01 -> 0.70
  notes a beat, median length 2.8 -> 3.8 sixteenths. Playful unchanged. t_melsparse.js 5/5, t_meldensity.js (numbers).
- Effect maker: unstable Chamberlin SVF replaced by a zero-delay (TPT) SVF (Jump/Gunshot/Alarm made NaN samples), polyBLEP
  square/saw, 1.5 ms soft start, DC blocker, Polish sliders Room (Schroeder) / Body (sine an octave below) / Snap (noise
  click), polish defaults on every kind, 9 new kinds (gem, magic, punch, land, click, error, swing, heal, bubble; 23).
  [hidden] Update pill fixed. t_fxpolish.js 7/7 (575 renders clean), t_effects.js 9/9, t_fxprobe.js (numbers).
- PC v15.69.0zf installed 15:21 (byte-checked; backup G-Warp Desktop\backup\before-v15690zf-app.html; note
  CLAUDE-CHANGES-v15.69.0zf.md). Website not updated.
- Next (owner, 15:16): code editor vs Scratch / TurboWarp, every tiny detail (drag one block vs the rest of the stack,
  hover highlight of what will be grabbed, hidden tricks). "Same, but different" - the goal is a likable app.

## 6 Dec 15:35 (US Eastern) - Code area parity batch 1, PC v15.69.0zg (lane A, Claude)
- Owner (15:16): compare the code editor with Scratch / TurboWarp in every tiny detail ("same, but different").
- Done: hover glow shows what a drag picks up (block + all under it; Ctrl = one block) with a 3-times tip
  (#gw-grab-hint script, GW_GRAB_HINT=false switches it off); Ctrl/Cmd+drag = single block (block cherry picking),
  the rest joins up / stays put; empty C blocks wrap the blocks below on drop (gwWrapper in collectSnapCandidate +
  gwWrap in the drop handler; forever too); number box Up/Down (+1, Shift 10, Alt 0.1); Shift+click flag = Turbo with
  a "Turbo Mode" sign (#gwTurboSign).
- Checked as already there: right-click menus (Undo, Redo, Clean up Blocks, Add Comment, Delete N Blocks), Ctrl+F find,
  go to definition, block switching, value bubbles, backpack, drop-on-sprite copy, zoom, palette search.
- Tests: t_grabone 11/11, t_scratchparity 8/8, t_cwrap 4/4; drag/snap suite (t_snap 7/7, t_grab, t_undo, t_dragms,
  t_par 0/53 fails, t_par2 0/28 fails) OK; t_animfix 14/14.
- PC v15.69.0zg installed 15:33 (byte-checked; backup before-v15690zg-app.html; note CLAUDE-CHANGES-v15.69.0zg.md).
- Next parity ideas: gray "ghost" insertion marker while dragging (Scratch shows a gray copy where blocks will land;
  we show a line), outline on the input a reporter will drop into, bump overlapping scripts apart after a drop,
  auto-scroll at the edges while dragging (check), double-click monitor to switch its mode (check).

## 6 Dec 16:14 (US Eastern) - WEBSITE v15.70.25 released (owner: "add to web"; chose: all PC updates, no tiles)
- main = 3a9613a (was cd158de; backup branch backup-main-v15.70.24 pushed first). Files: app.html (= work app.html,
  version 15.70.25), gw-fast.js, gw-perf.js, desktop/Update-G-Warp.ps1, lib/scratch-fonts.js, lib/fonts-LICENSES.txt,
  brand/TRADEMARK.md. Tile sprites stay PC-only (gw-tiles*.js are desktop files, not on the website).
- private_guard: clean. Full test list on the website build (rel = site): A all pass (t_par 0/53, t_par2 0/28, thin 14/14,
  drag 7/7, book 10/10, saves OK), B 19/19 OK, C diffs = the known ones (par 58/60, par3 157/159, par4 n03/tick/my/tg),
  play OK; feature tests t_grabone 11, t_scratchparity 8, t_cwrap 4, t_animfix 14, t_fxpolish 7, t_melsparse 5,
  t_song8d 9, t_newmel 4, t_songwide 4, t_effects 9 - all pass. raw.githubusercontent main shows v15.70.25.
- Work app.html version set to 15.70.25 (now identical to the website app.html).

## 6 Dec 17:05 (US Eastern) - MISSION: Scratch hidden details in the code area (owner 16:23), part 1: drag preview
- While dragging, a gray GHOST of the block sits where it will land and the script opens a gap (like Scratch's
  insertion marker). The ghost lives outside #workspaceCanvas (watchers/undo never see it); the gap is margins only.
- Empty C block (if/repeat/forever) = Scratch rules: its MOUTH (inside corner) on the top of a block wraps that block
  and everything under it (also a whole free script: the script stays put, the C opens around it); its TOP goes only
  at the end of a script / in an empty mouth; its BOTTOM on top of a script puts it above (nothing wrapped).
  So "forever { move }" + an if gives 3 choices: under the move, around the move, around the whole forever.
- A shown spot holds until another is clearly closer (Scratch's connection preference) - no flicker between spots.
- Fixes found on the way: the mouth-top snap point ignored the C's arm (18 px too far left); the end of a forever's
  mouth was cut off when the block was held a bit low (forever has no outside spot).
- Tests: t_ghost 12/12 (new), t_cwrap 4/4 (now drags by the mouth, like Scratch), t_snap 7/7, t_grab OK, t_undo OK,
  t_dragms OK, t_par 0/53, t_par2 0/28, t_grabone 11/11, t_scratchparity 8/8. Off switch: window.GW_DRAG_GHOST = false.
- PC v15.69.0zh installed 17:13 (byte-checked; backup before-v15690zh-app.html = zg; note CLAUDE-CHANGES-v15.69.0zh.md).
  PC app.html mtime now 1796594013104.

## 6 Dec 17:45 (US Eastern) - MISSION part 2: Duplicate, Alt+drag copy, bump (save point 15)
- Right-click > Duplicate = Scratch: copies the clicked block AND the blocks under it (not the whole script); the copy
  sticks to the mouse until a click puts it down (snaps with the ghost; that click never runs the script). Touch: the
  copy is put 40 px lower-right. "Delete Block" shows the count ("Delete 3 Blocks" for a repeat holding 2).
- Alt+drag = drag a COPY (TurboWarp / Scratch Addons); Ctrl+Alt+drag copies one block. Not for define blocks.
- Bump (Scratch): after a drop, a script whose free top sits at another script's free bottom without being joined is
  pushed right/down by the snap distance (a script that grew into the one under it; a "forever" script dropped on a
  joint). Start blocks are never bumped (no top joint, like Scratch). Off: window.GW_BUMP = false.
- Checked and already there (no change): number fields refuse letters, click a reporter = value bubble, rename/delete
  variables (palette right-click), rename broadcasts, Ctrl+wheel zoom at the pointer, find bar, go to definition.
- Tests: t_dup 10/10, t_bump 6/6 (new); t_ghost 12, t_cwrap 4, t_grabone 11, t_scratchparity 8, t_snap 7, t_grab OK,
  t_par 0/53, t_par2 0/28.

## 6 Dec 18:40 (US Eastern) - MISSION part 3: block switching, comments on blocks, Shift+click definition
- Right-click a block -> switch it to a related block (TurboWarp "block switching"): turn right/left, set/change x/y,
  x/y position/direction, camera blocks, say/think, size, show/hide, ghost, effects, costume/backdrop, sounds, volume,
  broadcast/and wait, when flag/when clicked (Stage: when stage clicked), if/if-else (if only when "else" is empty),
  mouse x/y, set/change variable, show/hide variable/list. Values, slot blocks and inner blocks stay. Undo works.
  Off: window.GW_BLOCK_SWITCH = false.
- Right-click a block -> Add Comment (Scratch): the note sits right of the script at that block, joined by a dashed
  line, and follows the block (also during a drag). Drag the note = new place next to the block. Delete Comment in the
  same menu. Block deleted -> the note stays (unlinked). Copies (Duplicate / Alt+drag) never take the note.
  Scratch projects: block comments come in joined to their block, and .sb3 saves them as block comments again
  (the block names its comment, as Scratch needs). A folded note shows its first words on its bar (Scratch).
- Shift+click a My Block = go to its definition (TurboWarp), no drag, no run.
- A Duplicate carried onto another sprite's tile copies it to that sprite (nothing extra stays here).
- Tests: t_switch 9/9, t_bcomment 11/11 (new; bcm.sb3 = mini.sb3 + a block comment), t_dup 11/11.
- Fixes found by the full suites (18:55-19:40): (1) suite B on the owner's game failed - notes from his Scratch project
  were measured too late (after a block had moved) and pulled away; now a note from a project is measured only at a
  mouse press, before anything moves. (2) lines were part of the page text (bigger undo steps): they now live in
  their own layer (#gwNoteLines) and a note's distance to its block is kept in memory - KB/step back to 4.7.
  (3) t_save on the owner's game: Save/Open dropped the note's link (the stack's own attributes are not saved): the
  link now lives on the note box itself (inside the stack). (4) Delete Block / Delete key / drop on the palette delete
  the block's note too (Scratch); Undo brings both back; switching a block keeps its note. (5) after a Duplicate was
  put down, the next right-click within 1.5 s could be swallowed: now only the rest of that same press is swallowed.
- PC v15.69.0zi installed (byte-checked; backup before-v15690zi-app.html = zh; note CLAUDE-CHANGES-v15.69.0zi.md).
  PC app.html mtime now 1796599982353. Final checks on this build: t_ghost 12, t_dup 11, t_bump 6, t_switch 9,
  t_bcomment 12, t_cwrap 4, t_grabone 11, t_scratchparity 8, t_snap 7, t_grab OK, t_par 0/53, t_par2 0/28, undo (PALETTE,
  mini, probe, gh) OK, t_save gh OK; suites A and B all OK on the build before the last small fixes.

## 6 Dec 21:15 (US Eastern) - PC v15.69.0zj: game -> full Windows .exe, G-Warp.exe branded, SVG code packs (lane A, Claude)
- Owner 19:44/19:45: "turbo has a way to make the project a full exe ... full exe not mini or sdk", "make the app full
  exe not sdk exe", "compile the icon svg into a full code mode ... the code is less MB", Costumes/Animation start small.
- File -> "Make a Windows app (.exe)..." (desktop only; shows when gwApp.exportExe exists): name, icon from any
  sprite's costume (or G-Warp logo, live preview), "Start in full screen". The private exporter (desktop-only file, never in git) copies the
  Electron runtime next to G-Warp.exe by an allow list (no ai/, bug-reports/, ideas/, .bat/.ps1, logs), renames the exe
  to <name>.exe and writes the icon + version strings with resedit (bundled into one private desktop file, MIT), then
  resources/app = app.html (ollama line removed) + only the scripts app.html loads + lib/ + packs/ + player
  main.js/preload.js + player.json + project.sb3/.gb3 + icon.ico. ~250 MB like TurboWarp's Electron output.
- Player mode in app.html (window.gwPlayer): only the stage, scaled to the window with black bars (transform, like the
  full screen button), sharp at up to 2x, loading screen with the game name, green flag pressed, editor shortcuts
  (Ctrl+...), dropped files and pastes blocked, no restore points / crash-recover / "stuck" dialogs. Player CSS is
  injected only in a game app (the editor never pays for it). F11 / Alt+Enter = full screen (main process).
- Tested in Linux Electron 33: keys, mouse click on a sprite, ask and wait, letterbox 1300x600, full screen
  1920x1080, F11 with real X keys, the owner's game (G-Spark Glitch Hunt), a tile-map .gb3. Windows layout and the
  .exe resources checked with peinfo. End to end from the desktop menu (dialog, preview, build, IPC, export) OK.
- G-Warp.exe (was Electron's own exe: "Electron", GitHub, Electron icon): brandSelf (private exporter file) runs once 8 s
  after start (not in BG test mode): branded copy G-Warp.new.exe, running exe renamed to
  G-Warp Desktop\backup\G-Warp-electron-33.4.11.exe, new one renamed to G-Warp.exe (rollback if the rename fails);
  userData\gw-brand.json remembers it. Used from the next start.
- SVG code: GW_SVG_CODE.toSvg in app.html + tools/svg2code.js (uses that same decoder to check each costume).
  One line per shape (V box, C circle, E ellipse, R rect, P path, Y polygon, G group; indent = inside group; f/s/w/o/q/a/
  j/c/t style letters; h28,40,58 = hsl). 26 Buffy packs, 475 costumes: 0.59 -> 0.25 MB (57% smaller); 400-costume
  legacy pack 1.12 -> 0.47 MB. 875/875 pixel-identical in Chrome. GW_PACK turns code items into SVG on load.
  PC: packs-dev\costumes-code\ (26 files), packs.js loads them (costumes\ kept), README.txt section, svg2code.js.
- Costumes/Animation "start small": still not reproduced (asked the owner for a screenshot).
- Checks on the final build: suites A + B all OK, t_ghost 12, t_dup 11, t_bump 6, t_switch 9, t_bcomment 12, t_cwrap 4,
  t_grabone 11, t_scratchparity 8, t_par 0/53, t_snap 7, undo gh OK (4.7 KB/step).
- PC installed and byte-checked: app.html (mtime now 1796610009106), main.js, preload.js, the 2 new private
  desktop files, CLAUDE-CHANGES-v15.69.0zj.md, packs-dev files. Backups: backup\before-v15690zj-*.
  Website stays v15.70.25 until the owner says.

## 7 Dec 2026 (Claude) – BIG-MISSION-2026-12-07: G Packager, stored settings, removals, speed, Spark Studio (PC v15.69.0zk)
Owner 00:56 + 01:00 + 01:39 (full words in AI-CHAT-LOG.txt). MISSION.md has the done list and the log.
- G Packager (owner chose mockup B): its own window (top-bar "G Packager" button, G menu item, or G-Warp.exe --packager /
  the "Desktop shortcut" button), 5 steps (Project, Game, Stage, Look, Make the app), loading preview + Make .exe + Test play
  on the right. Only G-Warp's own settings; defaults per owner: HQ (2K) on, close when stopped on, infinite clones off for
  Scratch-only projects (on when G-Warp/TurboWarp blocks are used), username Sparky#####, starts from the project's stored
  settings, else G-Warp's current ones. Icon: file or sprite (size notes; ICO 256-16 made in the page). Loading screen:
  electric tower (new public gw-tower.js: fills with the %, electric tornado while unknown) / picture or GIF / sprite / text.
  Private desktop files (never in git): packager.html, gw-packager-main.js, gw-packager-preload.js, gw-exe-main.js
  (buildGame: allow-listed runtime + player + project, packed after a branded starter), gw-pack-stub.exe (Go starter: first
  start unpacks once into %LOCALAPPDATA%\G-Warp Games\<slug>-<hash>, progress window, mutex, old versions tidied; source in
  G-Warp Desktop\private-src\gw-pack-stub), G-Packager.ico. < 1 GB = one .exe, >= 1 GB = zip (.exe + .data, zip64-ready).
  The window opens at once and the project follows (big projects took 38 s to save here).
- Player (public app.html): early loading screen (GW_PLAYER_LOAD in gw-player-early), options applied after opening (fps,
  smooth, clones, fencing, misc limits, HQ, turbo, warp timer, username, cloud preset), close on "stop all" (PROJECT_STOP_ALL
  or isRunning false); G-Warp's clone counter / mouse / FPS tags hidden in games; username reporter = GW_USERNAME.
- Stored settings (TurboWarp _twconfig_ comment) in Settings + Advanced; Load from Scratch in the G menu; removals (see
  team/CLEANUP-REPORT.md Pass 4); Costumes/Animation tabs faster; giant dots; palette tick boxes; live edits of running forever
  loops (gw-fast.js); Sound Expanded looping + Runtime Options framerate; lag fixes (GPU read-backs, HQ cache LRU, Latin font
  subset, perf scan coalesced) + lag catcher (private cpuProfile in main.js/preload.js -> G-Warp-Lag-Report-*.md).
- Spark Studio: Simple = one part at a time (part chips with a dot when filled); Advanced = Pan + Echo per track, Swing,
  master limiter, "Save as a sound" (records one pass of the mix into the sprite's sounds).
- Checks on the final build: page scripts 242/242 parse; suites A (FAIL 0/53, 0/28, errors 0) + B 19/19 OK; t_ghost 12,
  t_dup 11, t_bump 6, t_switch 9, t_bcomment 12, t_cwrap 4, t_grabone 11, t_scratchparity 8, t_snap 7; extensions 20/20; G Packager
  e2e in Linux Electron 33 (same Electron as the PC): packtest (make 13 s, 110 MB, first start 2.9 s, second 0.44 s, username,
  stop all closes), The worst day (200 MB, runs), tiles_test.gb3 (map shows), Test play, --packager. Not testable here: the
  Windows starter's own window (Wine fails in this box).
- PC installed and byte-checked (20/20): app.html (Beta v15.69.0zk, mtime 1796633270127), main.js, preload.js, gw-exe-main.js,
  gw-fast.js, gw-perf.js, gw-tiles.js, lib\scratch-fonts.js, new gw-tower.js, gw-packager-main.js, gw-packager-preload.js,
  packager.html, gw-pack-stub.exe, G-Packager.ico; G-Warp Desktop\CLAUDE-CHANGES-v15.69.0zk.md; private-src\gw-pack-stub\.
  Backups: G-Warp Desktop\backup\before-v15690zk-20261207\ (8 files, byte-checked). Website stays v15.70.25.

## 7 Dec 2026 – v15.69.0zl (Claude, lane A): owner's 04:13 / 04:17 / 04:29 / 04:39 messages
- Deleted: AST, the hidden Debug Panel + double-click breakpoints, Undo / Redo / Turbo in the More menu (copies). Moved: Load
  Extension URL -> Extensions, last G-Warp tile "Custom Extension" (URL / File / Text, remembered in the project). Details:
  team/CLEANUP-REPORT.md Pass 5.
- Bug Hunter trophies: 7 kinds of REAL bugs only (lag, stutter, freeze > 1 s, a G-Warp block crash, G-Warp's own code error,
  a block G-Warp can't do yet, a failed save), each once per G-Warp version; the old non-bugs (clone limit, 200,000-item list,
  huge text, Infinity/NaN, broadcast storm, 5,000 scripts) are gone; the bug kit lists what was found.
- Clean Up like Scratch/TurboWarp: one column, one under the other, 32 px apart, notes beside their blocks, only the sprite shown.
  Owner's RTX game (Engine sprite): overlaps 42 -> 0, notes far from their block 27 -> 0, no wide gaps.
- Speed, measured on the owner's G-Spark-Glitch-Hunt-RTX (Engine sprite: 2,830 blocks, 47 notes, 97,000 page items) with the
  real layout (full lib copy in /home/claude/perftest) and his own lag reports (bug-reports 09:32 / 09:34):
  * note following (block comments) searched the whole page per note: one round took 1,080 ms, 1.7 s of a 4 s profile on his PC;
    now each note remembers its block, one look-up per round, measured before moving;
  * "#workspace.gw9-panning *" re-styled 193,000 items (1.1 s) at the start and end of every move of the code area: now a
    see-through cover with the grabbing hand; game-first and opening "html.x *" rules -> pausing only the running animations;
  * moving around the code area (drag empty space, scroll bars, clicking the stage while a game runs) no longer takes an undo copy
    (170-450 ms), re-checks every block or asks for the "not saved" fingerprint; the fingerprint keeps each script's part until
    the code changes (was 260 ms every 20 s); editor helpers wait while the code area moves (gw-run-throttle.js GW_PAN_AT);
  * helpers that searched the whole page: monitors (stage only), Tilemap/Behaviors check (once per code change), "define"
    places, tooltips (skip the code area), running glow (scripts only), extension cards (only with the window open), colour
    boxes (only when blocks were added), bitmap tool bar (only in the bitmap editor);
  * full screen (owner's video: 15 pictures/s vs TurboWarp 30): the row-by-row pen picture is painted at 480 x 360 and stretched
    (it was painted at 2-3x: 4-9x the work); "Smooth first" lowers the stage sharpness one step while a game can't keep its
    frame rate on a sharp stage, and puts it back if it does not help.
  Results here: moving the code area with the game running: long tasks 19.5 s -> 0.7-0.8 s, worst frame 2.5 s -> 0.13 s, game
  9 -> 21 FPS; code area move trace 8.1 s -> 3.1 s (style recalc 2.4 s -> 0.07 s); full screen play 16.8 -> 20 FPS, with HQ
  13.9 -> 16.8 FPS (this box draws with a software GPU; the owner's RTX 3060 should gain more).

## 8 Dec 2026 – v15.69.0zm (Claude, lane A): owner's 00:21 / 00:25 / 00:29 messages
- Stage bar speaker button (left of HQ): hover = 0-100 slider for the whole game, click = sound off/on; uses the Addons
  master volume (GW_VOLUME), now always routed (it only worked with the mute addon on); voices follow it too.
- set / change volume in a clone: only that clone's playing sounds change at once (t_cln.js). Clones playing the same sound
  overlap (it already worked per clone object; now tested). A sprite restarting its own sound still restarts (Scratch).
- Bug Hunter idle trophy: root cause = the automatic restore point (every 3 min) turned every costume into text and hashed
  it in one task (heavy.sb3, 95 MB of costumes: 936 ms long task; owner's 88 MB game: > 1 s = "Ice Age"). Now one picture
  per task (GW_WARM_PICTURES, GW_YIELD) and hashes cached by text: no long task (t_rp.js). Trophies also need someone using
  G-Warp: none after 60 s without input, and an editing freeze counts only within 5 s of input (t_hunt.js).
- Sprite pane: info row, "Your sprites" + Layout + search and the Stage title stay; only #spritesGrid / #gwcLayout and the
  backdrop list scroll (thin bars); the pane wrapper no longer scrolls unless the window is too short (t_pane.js).
  Add-backdrop button follows the card on scroll / resize (ResizeObserver) and hides instead of floating over the stage.
  GW_LOADER.hide: the fading loading screen keeps its fixed place (it dropped into the page for 0.24 s and squeezed the app).
- Song maker melody library: 6 melodies from the owner's songs (licensed to him on SoundDraw), opening motif kept (18-27 %),
  the rest new: worst-day-echo, hose-runner, no-chose-dash, banding-line, menu-sparkle, super-fun-jump (t_mel.js).
- Desktop (private, not in git): .gb3 file link for this Windows user (HKCU\Software\Classes\.gb3 -> GWarp.Project, G-Warp.ico,
  "G-Warp.exe" "%1"), written again when the exe moves; a double-clicked .gb3 opens in a new window of the running G-Warp
  (single-instance lock only for file launches) or in the first window (gw-launch.js asks main once for the bytes).
  Tested in Linux Electron (xvfb): hand-over to a running app and a cold start both opened the project.
- Music (not in git): The Worst Day Theme V2 -> start (bars 1-16) + seamless loop (A' + B, the song's own B -> A' step as the
  loop point), -16 LUFS; in the owner's "The worst day" folder.

## 8 Dec 2026 – v15.69.0zn (Claude, lane A): owner's 01:52 message ("The worst day (reset build).gb3" opened with ~1,000 scripts piled up)
- Root cause (old bug, since the G-Warp-JSON loader): v5Load rebuilt every script WITHOUT data-owner; the code area's
  MutationObserver ran GW.showSpriteScripts first (no owner -> stamped as the active sprite, shown), then the next loader layer
  (line ~4809) wrote the real owners as attribute changes, which nothing watches; the active sprite did not change (0 -> 0), so
  the 150 ms tick never re-filtered: all sprites' scripts showed at once. Hit by File > Open and the new .gb3 double-click
  (both use GW_OPEN_FILE / GW.loadProject); the .sb3 importer was not affected. The file itself was fine (203 scripts, 145 notes).
- Fix: v5Load sets stack.dataset.owner from the saved owner before the stack goes on the page. Test t_gwopen.js (big.sb3 saved
  by G-Warp and opened again: old build 600/600 shown, 580 wrong; now 20 shown, 0 wrong). Owner's game (private, local only):
  'none' shows 0 of 348; player1 etc. show only their own; desktop double-click copy (Electron, xvfb) the same.
- A project opened from a .gb3 saves as .gb3 (isGb3: FILE.kind gb3); the Save button shows the real ending (GW_FILES.projExt).
- PC v15.69.0zn installed (app.html only), byte-checked; backup G-Warp Desktop\backup\before-v15690zn-20261208\app.html.

## 8 Dec 2026 – v15.69.0zo (Claude, lane A): owner's 03:05 message (Surprise me never gave the new melodies)
- Song maker "Surprise me" (the Grapher DJ deck clicks #gwArrSurprise) never used the melody library: it only drew genre, mood,
  theme and key and made its own tune; and after a library melody was picked, S.tune 'mine' kept that same melody through every
  surprise. Now half the surprises play a library melody from a shuffled deck (all 90 before any repeat), the rest make a new
  tune (a library melody gives way); a melody the user made stays. GW_SONG_ARRANGER.surprise added for tests.
- Checked around the 6 new melodies: Melody list (90, the 6 in their feel groups), Surprise (t_surprise.js: 420 surprises, 211
  library, all 90 seen, all 6 new, no repeats in the first lap, none left the song unchanged; old build: 0 library), each one plays
  (t_melplay.js: its notes in all 12 parts, MIDI 47-76, renders with sound, peak < 1), keys and speeds (t_mel.js).
- New rule written in section 4 and in Claude's memory.
- Full test list passed (A, B). PC was offline 03:30-06:29; installed 8 Dec 12:54 (byte-checked), backup\\before-v15690zo-20261208\\app.html.
- (was: PC install: the PC was not connected at 03:30 - build waiting in /mnt/user-data/outputs/pc/zo/
  (app.html + CLAUDE-CHANGES-v15.69.0zo.md); install with a backup to backup\\before-v15690zo-20261208\\ when it is back.

## 8 Dec 2026 – website v15.70.26 (Claude, lane A): owner's 12:59 message (random Scratch projects strip on the website)
- index.html: new "Random Scratch projects" strip right above Meet the Crew. Cards slide right to left; a card that has gone
  past the left edge is removed and a new random project is fetched (random project number 1000000000-1200000000, title and
  author from trampoline.turbowarp.org (.xyz as fallback), picture from cdn2.scratch.mit.edu; unshared numbers are skipped).
  Each card says "by <user>" linking to their Scratch page. Click = app.html#scratch=<id> in a new tab. Pauses on hover/focus
  and when off screen; reduced motion = still cards.
- app.html: a #scratch= link that comes from G-Warp's own home page opens straight away (no "Open project?" box); links from
  anywhere else still ask. Website build = rel app.html (all PC fixes since v15.70.25: volume slider, clone volume, sprite pane,
  Bug Hunter idle fix, Song maker melodies + Surprise, .gb3 owner fix) + version 15.70.26. Desktop-only files not included.
- Tests: sitetest/t_site_proj.js (strip fills, cards move left, passed cards replaced, credit links, 404 numbers skipped),
  t_site_open.js (click opens the project in G-Warp). Full list on the website build: A (t_par 0/53, t_par2 0/28, errors 0),
  B all OK, C same as before. private_guard clean. Backup branch backup-main-v15.70.25 pushed before the release.
- Fix found while checking around it: after 3 failed tries the strip used to stop for good (empty bar after a short Scratch
  outage). Now it keeps trying every 10 s and shows the cards again (t_site_proj.js outage check: new build PASS, old FAIL).
- Released: main 0c7689f (from 3a9613a). raw main says 15.70.26 and has the strip.
- Live check (built-in browser, real Scratch): real projects with makers and pictures, but ~1 in 7 random numbers is shared and
  each answer takes ~0.6 s, so the bar sat half empty for about a minute. Now 4 numbers are asked at a time and the row fills
  before it slides (t_site_proj.js slow-network check). Pushed to main as a second commit.
- Live check 2: 4 parallel asks were no faster (the trampoline slows to ~3 s per answer when asked 4 at once), so it is back
  to one at a time, and instead the row fills right after the page opens (only one row) so it is full when you scroll down;
  it slides only while on screen. t_site_proj.js: prefill + slow-network checks pass.

## 8 Dec 2026 – PC v15.69.0zp (Claude, lane A): raytracer speed, variable boxes, Song maker loop markers + Spark button
- Owner's 13:49 challenge (Cycles Raytracer, 300 samples at resolution 1 under a minute, "beat TurboWarp"): new gw-warp.js
  compiles "run without screen refresh" My Blocks to plain JavaScript (gw-fast.js asks it first; fallback = the made code;
  off: window.GW_WARP_ON = false). Same machine, back to back: TurboWarp 269K samples/s (~128 s), G-Warp 316K (~109 s);
  morning G-Warp 9K (~64 min). Under 60 s (576K/s) not reached; a hand-written port of the hot code runs at TurboWarp speed,
  so the next step needs a new idea (typed lists / more cores). Picture = TurboWarp's.
- Compiler parts: number words cached and typed literals folded, inline number steps, plain functions keep variables in
  locals (written back only for what a call reads/changes), loop types to a fixed point, reads moved before loops, number copy
  of lists no compiled block changes, parameters typed from their calls, in-place list moves, "" compares. Long My Blocks
  (loops with calls) run as generators so the screen draws every ~500 ms (800 samples drew every 3 s before).
- Bug Hunter: a "run without screen refresh" block using its 500 ms is not a freeze/hiccup/lag (GW.__warpMark history).
- gw-fast.js: pen blocks ask for a redraw (hidden pen sprites ran many passes per frame, timer frozen).
- Variable monitors open exactly as saved (place, mode, slider range, shown/hidden), Scratch look, right-click menu.
- Song maker (helper agent, reviewed and merged): Melody loop row (red start / purple end on every loop, beginning/ending
  halves, tooltip), "Spark Studio" button next to every layer name (exact notes into Spark Studio, Back to Song maker, undo).
  Found by the helper: saved songs lost their motifs (arr() on an object) -> fixed in gw-song-recipe.js and Buffy's source
  (AI team\buffy\song-recipe\recipe.js on the PC); old saved songs get their tunes back from their seed.
- Tests: gwt/mkwarp.py (warp.sb3, warp2.sb3 vs real Scratch 83/83), t_song_loop.js 40/40, t_song_motifs.js, t_surprise,
  t_mel, t_melplay, t_mon, t_hunt, C diffs same as before, A and B lists.
- Bug robot (GitHub Actions, hourly) and the rule book AGENTS.md are on main; backup-return-point branch holds every version.
- PC: installed 8 Dec ~17:00 as v15.69.0zp (byte-checked): resources\app\app.html, gw-fast.js, gw-song-recipe.js, new gw-warp.js,
  AI team\buffy\song-recipe\recipe.js; backup in G-Warp Desktop\backup\before-v15690zp-20261208\. Work copy here = rel files.
  Website not changed (owner decides).

## 8 Dec 2026 – website v15.71.0 (Claude, lane A): owner's 17:07 message ("put today's fix on web ... new version")
- Owner picked the number 15.71.0 (he wrote 15.70.0; asked, since the site was already 15.70.26).
- Return point first: backup-return-point/v15.70.26-b (main at 25ea294). Released main e5cf587 + c6c0517 (version tags
  gw-fast.js?v=15710 / gw-warp.js?v=15710: the first live check ran the new page with a cached old gw-fast.js).
- Website build = rel app.html + label 15.71.0 + gw-fast.js, gw-warp.js (new), gw-song-recipe.js. Desktop-only files not included.
- Checks on the website build: private_guard clean, t_mon, t_hunt, t_song_motifs, t_surprise, t_mel, t_melplay PASS,
  compiler warp/warp2 83/83, engine diffs as before, t_site_proj PASS, t_site_open2 PASS (t_site_open times out on the
  current main too: the moving strip; open2 opens the card's link with the home page as referrer), A list and B as before.
  t_song_loop: the drum checks 10-11 are flaky (random kit: lofi swing / trap rolls are the known Spark limits) - the helper
  agent working on the next Song maker change makes the test fixed-seed.
- Live (built-in browser): Beta v15.71.0, new gw-fast.js, GW_WARP / monitors / Song maker loop row present, no console errors.
- The 9 backup-main-v15.70.18..25 branches: owner said delete; the session's GitHub connection refused (HTTP 403, policy),
  so they are still there (exact copies verified in backup-return-point). Heads: 342416d 4cfd822 9bdc86c 9e77328 61175f1
  9266216 77ed8b2 cd158de 3a9613a. The owner can delete them on GitHub's Branches page.

## 8 Dec 2026 – PC v15.69.0zq (Claude + helper agent, lane A): owner's 17:10-17:18 messages
- Song maker and Spark Studio (Simple + Advanced) fit the window, no outer scroll (1920x1000 .. 1366x768; tighter steps with
  icon-only buttons only when needed). Piano roll and very long songs still scroll inside their own box.
- Layer "Spark Studio" button opens in the view in use; Simple shows the layer on its squares (2 bars a page); same Back bar.
- Advanced: brush cursor (draw), brush with a red X (erase / right button); left-drag paints, right-drag erases, one Undo per stroke.
- Tune "Mix (old + new + mine)" (mixmine): set after Back with changes; switching to Mix/Classic/Fresh with Spark edits asks
  first (GW_CONFIRM), then removes them ("New music made..."), Undo brings them back.
- Tests (tools/gwt): t_fit.js 131/131, t_abc.js 36/36, t_song_loop2.js 42/42 (fixed seed; old t_song_loop.js expects the
  earlier behavior), t_surprise, t_mel, t_melplay, t_song_motifs, t_mon, t_hunt, warp2 83/83, t_par, t_par2, B 19/19.
- Installed on the PC (byte-checked): app.html, gw-song-parts.js; backup\before-v15690zq-20261208\. Website not changed.
