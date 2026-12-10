# Return point v15.71.0-b

- Saved from: main at commit e1e3c87 (2026-12-09)
- What it is: Website update 9 Dec: Song maker showcase, real Animation demo, new docs, terms/privacy/security, Freebuff rules (#24)

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### Website: Song maker is the proudest part; Terms, Privacy Policy, Security and Freebuff rules (9 Dec 2026) (f39aeb3, 2026-12-09)

Home page
- New "The Song maker" section right under the top (owner: "our most proud thing is
  the Song maker"): genre, mood and theme, Generate or Surprise me with Grapher the DJ,
  editing parts, Spark Studio, Save song to sprite or WAV, free to use. The song player
  moved here from "What's in it"; nav link added; hero line mentions it.
- Random Scratch projects: each card now links to its Scratch page (credit for the
  CC BY-SA 2.0 licence, and Report is there); a project Scratch took down (451) is
  skipped instead of pausing the strip for 10 s; licence and report note under the strip.

Legal and safety (all "Last updated: December 9, 2026", plain language)
- docs/terms.html rewritten: projects made by other people (home page strip, web
  loader, bug robot), CC BY-SA 2.0 and credit, no affiliation (Scratch, MIT, TurboWarp,
  PenguinMod), Song maker music rules, acceptable use, no warranty, changes, contact.
- docs/privacy.html (new): what stays on the device, the visit counter, every outside
  website G-Warp connects to and when, what is public (bug robot issues), children's
  privacy, how to remove something.
- docs/safety.html: safety tips plus "Report a security problem" (#security).
- SECURITY.md (new): private reporting, scope, testing rules.
- Footer of every page: Privacy Policy and Security links; MIT added to the
  "not affiliated" line. Docs side menu: Privacy Policy.
- docs/credits.html: the instrument samples come from scratch-vm 5.0.238, which is
  AGPL-3.0-only on npm (the page said BSD 3-Clause; that was versions before 5.0.0).
- docs/parents.html links the Privacy Policy; changelog entry; sitemap updated.
- Owner placeholders are marked "[OWNER TO FILL IN: ...]" (contact email, governing
  law, optional minimum age).

Agents
- FREEBUFF.md (new): Freebuff's job is bug hunting and fixing only; where to look,
  what it must never do, how to report. AGENTS.md points Freebuff to it.

No app code changed (app.html, gw-*.js, tools/, .github/ untouched).


### Privacy and licence fixes: robot posts no titles or usernames, local heading font, BSD instrument sounds (9 Dec 2026) (c16a938, 2026-12-09)

- Bug robot: public issues and run summaries show only the project number and links, no project titles or
  Scratch usernames (many makers are children); "@name" / "#12" in an error message no longer pings or links.
- Home page: the Chakra Petch heading font is served from site/fonts (SIL OFL 1.1), so the page no longer
  contacts Google Fonts. Privacy Policy and Credits updated.
- Instrument sounds: load scratch-vm 4.8.115 (the last BSD-3-Clause release) instead of 5.0.238 (AGPL-3.0);
  the music sample files are byte-identical. Credits updated.


### Home page shows the editor as it really looks: Animation tab demo, Song maker Generate demo, real screenshots (9 Dec 2026) (ca25645, 2026-12-09)

Owner (11:16): "everything the app has must be showcased ... the way it really looks in the app".
- What's in it: the old flipbook demo is now a working copy of the Animation tab. Its 8 frames are
  G-Spark's real walk made by the editor itself, and the bones are drawn where the editor's own
  solver puts them, in the editor's colours (play, step, frames, onion skin, loop, floor, pick a bone).
- Song maker: a "Generate" button next to Play, clearly marked Demo: it picks one of the three songs
  on the page at random and plays it. Fresh screenshot of the Sounds tab and Song maker.
  Numbers: 28 genres, 16 moods, 12 themes, 114 ready melodies.
- Safety labels drawn like the editor's badges, plus Unverified (next update).
- New "More of the editor" gallery: Spark Studio, Effect maker, G-Spark AI, SVG 360, Big map
  (real screenshots, SVG 360 and Big map marked Preview like in the editor). New hero screenshot (v15.71.0).
- New sections: speed (the measured Cycles Raytracer test only: about 50 s vs about 112 s, same 2-core
  computer) and an honest comparison with Scratch, TurboWarp and PenguinMod. Devlog, FAQ and nav updated.
Old images are kept (not deleted). Visit counter not touched.
Tested in headless Chrome: 0 JavaScript errors, no sideways scrolling at 390 px, demos clicked through.


### Docs and rules in sync: getting started, FAQ, compare, speed, roadmap; guides rewritten from the current editor (9 Dec 2026) (9c12be3, 2026-12-09)

Owner: "add more information ... synchronization of the rules ... on GitHub: synchronize the rules and everything".
- New pages: Getting started, FAQ, How G-Warp compares, Speed, Roadmap.
- Rewritten in short, plain sentences from the current editor: costumes (with SVG 360 and Big map),
  animation, sounds and Song maker, extensions, AI helpers, keyboard shortcuts, parents and teachers,
  changelog (v15.70.18 to v15.71.0 + next update), AI team, docs home.
- Rules synced: extension labels use the editor's own words on every page (Unverified described as
  coming in the next update); privacy lists Camera photos, the backup trampoline and when unpkg sounds
  load, and says G-Spark AI sends nothing; terms, safety, glossary, SECURITY.md match.
- AGENTS.md: a team section (Claude leads, Freebuff bug hunting and fixing only, only the owner and
  Claude touch main, one backup branch). README: same team, emojis out, broken notices link fixed.
- Every docs page: one sidebar menu with the new pages; header logo is the bolt icon, not an emoji.
- Sitemap: new pages and dates.
Tested in headless Chrome: 34 pages, 0 JavaScript errors, 1673 internal links and anchors OK,
no sideways scrolling at 390 px. OWNER TO FILL IN placeholders left as they were.


### Docs: Scratch link note uses the real website address, troubleshooting points to private security reports (9 Dec 2026) (10fe0ce, 2026-12-09)

- docs/scratch.html: the old "website address awaiting owner confirmation" note is replaced by the real
  app.html#scratch= link (links from other websites ask first); "Look like Scratch" is in Settings.
- docs/troubleshoot.html: GitHub issues are public; security problems go to the private report form; FAQ link.
- Sitemap dates.
Tested in headless Chrome: 34 pages, 0 JavaScript errors, 1676 internal links OK, no sideways scrolling at 390 px.


### Credits: drop the line about a desktop copy of the instrument sounds (public pages describe the website only) (f0ad769, 2026-12-09)


### Visit counter: totals start again from 9 Dec 2026; the owner can stop counting his own browser with #nocount (18d2e7f, 2026-12-09)

Before 9 Dec the visitors were only the owner and his friends. The database can only count up,
so stats.html shows the numbers after the 9 Dec values. Opening any page once with #nocount
(or ?nocount) stops that browser's visits being counted; #count switches it back.


### Contact without email (GitHub's private report form), US law line, age rule kept (owner, 9 Dec) (7ba938b, 2026-12-09)


### Bug robot: also report scripts that G-Warp's engines stopped with an error (logged as warnings), found by A1 on 9 Dec (779f9e2, 2026-12-09)


### Website update 9 Dec: Song maker showcase, real Animation demo, new docs, terms/privacy/security, Freebuff rules (#24) (e1e3c87, 2026-12-09)

2 of 3: Website update (9 Dec): Song maker showcase, real Animation demo, new docs, terms/privacy/security, Freebuff rules
