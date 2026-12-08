# Return point v15.70.23

- Saved from: main at commit 77ed8b2 (2026-12-03)
- What it is: G-Warp v15.70.23 on the website (owner request): Gemini's five ideas

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### Website uses the whole screen from left to right (owner request) (9266216, 2026-12-03)

- Landing page: no more 1080 px column. Every band runs edge to edge; on wide screens the hero
  screenshot is bigger, the crew cards lie down, the story runs in two columns beside "Good to know",
  the 4 steps share one row, the two big features sit side by side, and the small features, devlog
  and questions spread into columns. Phones and tablets keep their layout.
- Docs and tutorials (27 pages): full width, page list on the left, readable text in the middle and
  an "On this page" list on the right on wide screens (site/wide.css + site/wide.js).
- Footer: full width on every page.
The app itself (app.html) is not changed.


### G-Warp v15.70.23 on the website (owner request): Gemini's five ideas (77ed8b2, 2026-12-03)

- Power switches in the header (Code, Music, Art): each one lights its own wire across the page;
  switching a wire off dims its mascot. Remembered on the visitor's computer.
- Song maker player: three real songs made with the Song maker (Trap, Lo-fi, Rock), 30-second
  previews, nothing changed after the Song maker made them.
- Safety labels explain themselves on hover, focus or tap (the app's own wording, with an example).
- Animation flipbook: G-Spark's real costumes from the sprite library, slider, play and onion skin.
- Bug Hunter board: a ticker of the real bug reports on GitHub (security reports left out), with a
  Report a bug button.
- App: the "G-Spark Poses" sprite's costumes 2-4 were empty (drawn outside their frame); fixed.
Full test list: same results as v15.70.22.


