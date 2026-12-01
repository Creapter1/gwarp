Probes used on GTA ONLINE (1 Dec 2026, stage 3.0). Usage: node <probe>.js <project.sb3>   (APP=/path/app.html to pick a build)
The GTA ONLINE .sb3 is someone else's project (the owner's download): NEVER commit it.
gtatally3.js  which blocks still take a slow path (rt.run / rt.call / rt.fv / rt.cond ...) during 3 s of running, with counts
gtaprof2.js   4 s CPU profile: top self time, top total time, and who calls querySelectorAll / querySelector / getAttribute / drawImage
gtatrace.js   4 s DevTools trace: main-thread time by event (Layout, Paint, style, GC, scripts)
gtainv.js     what keeps invalidating style / layout (with stack), and who forced layouts
shadow.js     reads the "Set P1" My Block's inputs and the x1 / y1 / z1 variables after 3 s (the variable-vs-input bug)
leafstat.js   how many My Block calls were written in place (GW_FAST.stats.leafCalls) after the green flag
