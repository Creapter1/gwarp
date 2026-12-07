# MISSION (owner, 6 Dec 19:44-19:45): editor first-open size bug, project -> full Windows .exe, G-Warp itself a full exe,
# SVG icons -> code (smaller, for the website)
Goal: ship these on the PC (letter build zj); website only when the owner says.

## Done means (checks)
1. Costumes / Animation open full size the first time (owner's bug). Needs a repro or his screenshot.
2. File -> "Make a Windows app (.exe)": a folder with <name>.exe (full Electron, like TurboWarp's), game icon + name,
   only the stage shown, green flag auto, keys/mouse/ask/tile maps work, nothing private copied. Tests prove each.
3. G-Warp.exe shows G-Warp's icon/name (not "Electron"); old exe kept in backup; no risk to the shortcut.
4. SVG costume packs -> short drawing code; app loads code packs; every costume pixel-identical; files smaller.
5. Suites A + B and the feature tests pass; PC zj installed with backups; PROGRESS/MISSION updated; lock freed.

## Progress log
- 19:50 lock taken. Bug (1): 12+ repro tries (Chrome + real Electron, sizes, zoom 125/150 %) - not reproduced; asked
  the owner for a screenshot.
- 20:30 (2) player mode in app.html (window.gwPlayer) + private exporter (desktop-only) + menu item. Linux Electron:
  keys, mouse, ask, letterbox 1300x600, full screen 1920x1080, F11 (real X keys), owner's game, tile .gb3 - all OK.
  Windows layout + resedit icon/version checked (peinfo). End to end from the desktop menu OK.
- 20:35 (3) brandSelf (once after start: branded copy, running exe renamed into backup) - tested on a Windows exe copy.
- 20:40 (4) svg2code.js + GW_SVG_CODE decoder: 26 packs / 475 costumes 0.59 -> 0.25 MB, 875/875 pixel-identical.
- 21:15 suites A + B and feature tests pass; PC zj installed (byte-checked, backups). Checks 2-5 done.
  Check 1 waits for the owner's screenshot (not reproducible here).
MISSION COMPLETE except check 1 (needs the owner). Later: a Mac app, an installer (setup.exe) for G-Warp and games,
the 25 legacy 400-costume packs as code (~26 -> ~11 MB) if wanted, code packs on the website when the owner says.
