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
