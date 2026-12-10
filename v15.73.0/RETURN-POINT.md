# Return point v15.73.0

- Saved from: main at commit 18dca18 (2026-12-10)
- What it is: Merge pull request #33 from Creapter1/claude/zapwarp-1210

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### G-Warp v15.72.2 on the website (owner request): list items get an x, "G Wrapper" as second name (4fd6ca1, 2026-12-10)

- List boxes on the stage: an x at the end of each item deletes just that item (shows on hover, while typing, always on touch screens)
- "Clear all items" left the list's right-click menu, so a whole list can't be wiped by mistake (Undo only undoes code, like Scratch)
- Home page: G-Warp is also called G Wrapper (title, description, intro text), so both names can find it


### Merge pull request #31 from Creapter1/claude/app-update-1210 (2028131, 2026-12-10)

G-Warp v15.72.2 on the website: x on list items, G Wrapper as second name
### ZapWarp v15.73.0 app: G-Warp is now called ZapWarp (visible names, page title, links to the new address) (5edfeb3, 2026-12-10)

Hidden code names, log prefixes, saved-file metadata and file names stay as they were, so old projects open as before.


### Website and docs: G-Warp is now ZapWarp, new address creapter1.github.io/zapwarp (fdb4600, 2026-12-10)

- Every page and document a reader sees says ZapWarp: titles, meta and og: tags,
  headings, header and footer, image alt text, the three diagram SVGs.
  "G Wrapper" is gone and "GWrap AI" is now "G-Spark AI".
- Home page: title, description, og:title and the intro start
  "ZapWarp (formerly G-Warp)"; the big heading says ZapWarp.
- First mention in terms, privacy, safety, README.md and brand/TRADEMARK.md is
  "ZapWarp (formerly G-Warp)". TRADEMARK.md now names "ZapWarp" as the protected
  name. Terms, privacy and safety "Last updated" is December 10, 2026.
- Changelog: a new first entry for 10 Dec 2026 about the new name and address;
  older entries use the new name too.
- Absolute addresses now use https://creapter1.github.io/zapwarp/ and
  https://github.com/Creapter1/zapwarp (canonical, og:url, og/twitter images,
  sitemap.xml, footers, docs, README, SECURITY, FREEBUFF, AGENTS, the Bug Hunter
  board's GitHub API address). Relative links and file names are unchanged.
- AGENTS.md: one line saying ZapWarp (formerly G-Warp) is the same app with a
  new name and address, and that bug robot issues still use the old name.
- Kept on purpose: G-Spark, G-Spark AI, G Packager and the G logo letter; the
  hidden trace mark in site/anim/walk-*.svg; the comment in site/footer.css.
  app.html, root .js files, lib/, packs/, desktop/, tools/bug-robot/ and
  .github/ are untouched.


### Bug robot: new repo name and address (ZapWarp, 10 Dec 2026) (e4b685c, 2026-12-10)


### Merge pull request #33 from Creapter1/claude/zapwarp-1210 (18dca18, 2026-12-10)

ZapWarp v15.73.0: G-Warp is now called ZapWarp (app, website, docs, new address)
