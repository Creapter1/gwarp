# Return point v15.70.26

- Saved from: main at commit 30710c6 (2026-12-08)
- What it is: Website: Google Search Console verification file

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### G-Warp v15.70.26 on the website (owner request): random Scratch projects strip (0c7689f, 2026-12-08)

- Home page: a "Random Scratch projects" strip above Meet the Crew. Cards slide right to left;
  a card that has gone past the left side is removed and a new random shared Scratch project
  comes in. Every card credits its Scratch maker (link to their page) and opens the project in
  G-Warp. Pauses on hover/focus and off screen; still cards with reduced motion; keeps retrying
  after a Scratch outage.
- app.html: a project opened from G-Warp's own home page loads straight away; links from
  anywhere else still ask first. Includes all PC fixes since v15.70.25 (volume slider, clone
  volume, sprite pane, Bug Hunter idle fix, Song maker melodies and Surprise, .gb3 loading fix).


### Website: random projects strip fills faster and fills before it slides (adadca2, 2026-12-08)

- Looks up 4 random project numbers at a time (most numbers are not shared projects),
  so a new card comes in about every second instead of every 4 seconds.
- The row fills up first, then starts to slide, so it never shows half empty at the start.


### Website: projects strip asks Scratch one number at a time again and fills before you scroll to it (b473345, 2026-12-08)

- Live check: TurboWarp's trampoline answers 4 parallel asks no faster than 1 at a time, so
  the strip is back to one ask at a time (lighter on their free service).
- The row fills while the page is open (only up to one row), so it is full by the time you
  scroll down to it; it slides only while on screen.


### Website: Google Search Console verification file (30710c6, 2026-12-08)

Lets the owner's Google Search Console account confirm it owns
https://creapter1.github.io/gwarp/ so Google can index G-Warp.
Keep this file: removing it un-verifies the site.


