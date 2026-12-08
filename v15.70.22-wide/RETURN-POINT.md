# Return point v15.70.22-wide

- Saved from: main at commit 9266216 (2026-12-03)
- What it is: Website uses the whole screen from left to right (owner request)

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


