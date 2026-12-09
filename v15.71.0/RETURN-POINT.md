# Return point v15.71.0

- Saved from: main at commit c6c0517 (2026-12-08)
- What it is: v15.71.0: version tags on gw-fast.js and gw-warp.js so browsers never mix a cached old file with the new page

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### G-Warp v15.71.0 on the website (owner request): faster run-without-screen-refresh blocks, variable boxes as saved, Song maker melody loop markers and Spark Studio button (e5cf587, 2026-12-08)

- gw-warp.js (new): "run without screen refresh" My Blocks run as plain JavaScript (Cycles Raytracer 316K samples/s
  vs TurboWarp 269K on the same machine); long blocks still let the screen draw every 500 ms; off: GW_WARP_ON = false.
- gw-fast.js: pen blocks ask for a redraw; long deliberate warp frames are noted so the Bug Hunter does not call them
  freezes, hiccups or lag.
- Variable monitors open exactly as saved (place, mode, slider range, shown/hidden), Scratch look, right-click menu.
- Song maker: Melody loop row (red start / purple end on every loop), Spark Studio button next to every layer name,
  saved songs keep their melody (gw-song-recipe.js; old saved songs get it back from their seed).
- Checked: compiler vs real Scratch 83/83, engine diffs as before, Song maker tests, variable boxes, Bug Hunter,
  website tests, A and B lists, private check clean. Return point v15.70.26-b saved first.


### v15.71.0: version tags on gw-fast.js and gw-warp.js so browsers never mix a cached old file with the new page (c6c0517, 2026-12-08)


