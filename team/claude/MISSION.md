# MISSION (owner 7 Dec 00:56): big mission - G Packager + fixes + big check (4-5 h). PC build letters continue (next zk).
Rules: keep MISSION.md updated after each step; lock taken (RUN-LOCK.md); PC install = stage, backup, commit with mtime, cmp.

## To-do (done means)
1. G Packager = own app (option B steps: Project, Game, Stage, Look, Make). Opened by a G-Warp top-bar button with the
   project loaded, or by itself (pick/drop .sb3/.gb3). Loader: electric tower + electricity tornado, % fills the tower.
   Only options G-Warp has (HQ = 2K only). No green flag/stop/pause/fullscreen buttons; game auto-starts.
   Defaults: close window when project stops ON; infinite clones OFF for plain Scratch .sb3 (ON for G-Warp projects);
   username "Sparky" + random digits (as the app's setting). Icon: 1) choose a file 2) choose a sprite; size check
   (square, >=256 or vector; G Packager scales to 16-256). Loading screen: default / file (picture, GIF) / sprite / text.
   Tile maps (.gb3) fully inside. Output: < 1 GB one .exe; >= 1 GB a zip with exe + data file.
2. Settings: "save into this project" (TurboWarp-style stored settings); packager reads them.
3. Online: "Load from Scratch" (URL/ID) under the G logo menu (move the hidden existing feature).
4. Delete (not hide) Gemini Review, AI report, Preview, contract.
5. Animation tab loads 1-2 s on desktop -> instant.
6. Giant dots bug: code monitors on (variables, mouse x/y), then Costumes > Animation -> dots huge.
7. Palette checkboxes aligned like Scratch, nicer.
8. Live code updates while running (edit a running forever loop -> takes effect, like TurboWarp).
9. "Animation sometimes doesn't trigger" - find which, fix.
10. Spark Studio: Simple simpler/slicker, Advanced really advanced.
11. Big check: every option, place, extension works; no lag, no weird details.
12. List features we may not need (what they do) -> owner decides.

## Progress log
- 02:25 Done: 2 (stored settings, _twconfig_ comment + projectRuntime twConfig + Advanced/Settings tick box), 3 (G menu "Load from
  Scratch"), 4 code (remove_dev.py removed 73,764 bytes: Gemini Review, AI Report, Preview, Contract; docs still to write),
  5 (thumbs 128 px, content-visibility, Graffy idle; Costumes 2671 -> ~300-600 ms), 6 (dots hidden when no monitor wants them),
  7 (palette tick boxes), 8 (forever loops pick up edits live; GW_LIVE_EDIT=false turns off). 9: electricity, animation blocks,
  Animation tab Play all fire every time in tests -> ask owner which one.
- 01:39 owner request (The worst day lags vs TurboWarp): added lmsSoundExpanded start/stopLooping + isLooping, runtimeoptions
  getFramerate; removed GPU readbacks (alphaData/alphaOf/rgbaOf), HQ cache LRU, Latin font subset, perf scan coalesced,
  lag catcher (CPU profile -> G-Warp-Lag-Report-*.md on his PC). 5-min Chrome run ~57 FPS, heap ~400 MB.
- Next: G Packager (1), then 10, 11, 12, docs, PC install zk, logs, push.
- 03:20 G Packager built and tested on Linux Electron: top-bar button + File menu item (window opens at once, project follows),
  packager.html (5 steps, tower preview, Make .exe, Test play, desktop shortcut, --packager alone), gw-packager-main.js +
  gw-packager-preload.js (private), gw-exe-main.js buildGame (one .exe < 1 GB via Go starter gw-pack-stub.exe; zip .exe+.data
  >= 1 GB), player options (turbo/fps/smooth/HQ/clones/fencing/limits/warp/username Sparky#####/close when stopped/cloud),
  loading screen (tower/picture/sprite/text) early in the page (gw-tower.js public). Tests: packtest e2e (make 13 s, first start
  2.9 s, second 0.44 s, username, stop all closes), big "The worst day" exe 200 MB runs (ready after 76 s here, 16-27 FPS here).
  Not testable here: the Windows starter's own window (Wine broken in this box) - Linux build of the same code tested.
- 03:40 Spark Studio (10): Simple = one part at a time (chips, dot when filled); Advanced = Pan/Echo per track, Swing, limiter,
  "Save as a sound" (tested: 5.2 s "Spark mix" added). Big check (11): extensions smoke test 20/20 (every block called with its
  defaults), pen stamp/clear draw and are no longer "missing", stop this script / other scripts never close a game, suites A
  (0/53, 0/28, errors 0) + B (19/19), t_ghost 12, t_dup 11, t_bump 6, t_switch 9, t_bcomment 12, t_cwrap 4, t_grabone 11,
  t_scratchparity 8, t_snap 7; G Packager e2e: packtest, The worst day (200 MB exe runs), tiles_test.gb3 (map shows), Test
  play, --packager alone. Lag catcher now also catches stutter (6 freezes >= 80 ms in 10 s) - owner's 01:24 speed check:
  38 FPS, 40 freezes in 22 s. Report texts that named the removed AI Report window fixed. Removal docs: CLEANUP-REPORT Pass 4.
- 03:58 PC v15.69.0zk installed: 20 files byte-checked, backups in G-Warp Desktop\backup\before-v15690zk-20261207 (8/8).
- MISSION COMPLETE (owner checks left: which animation "sometimes doesn't trigger"; a made .exe on Windows; features list).

## Later (not done, ideas)
- Save speed: exportSB3 re-encodes every bitmap costume (toDataURL, 4.5 s of 30 s for The worst day here); reuse the cached PNG
  when the costume was not edited (check the lazy-costume case first).
- G Packager: two different games with the same name share an unpack folder name (they would unpack again in turn); add a
  project fingerprint. Windows-only checks of the starter (progress window, SmartScreen, Defender) on the owner's PC.
- G Packager outputs for Mac/Linux/HTML; a website G Packager page (needs the runtime hosted somewhere).
- Spark Studio Advanced next: note velocity, more tracks, effects carried into the Song maker.
