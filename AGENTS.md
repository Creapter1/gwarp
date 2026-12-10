# Rules for every AI agent working on ZapWarp (Freebuff, Codex, Claude, anyone)

Read this whole file before you touch anything. If you cannot follow a rule, stop and ask the owner.

ZapWarp (formerly G-Warp) is the same app with a new name and a new address (10 Dec 2026): https://creapter1.github.io/zapwarp/ and https://github.com/Creapter1/zapwarp . The bug robot's issues, older issues and some file names still use the old name.

**Freebuff:** also read [FREEBUFF.md](FREEBUFF.md). It says what your job is: bug hunting and fixing bugs only.

## The team (9 Dec 2026)
- **The owner (Creapter1)** decides everything and is the only one who merges pull requests into `main`.
- **Claude** leads the AI team: features, the website, the docs and the tests. Claude changes `main` only when the owner asks, and only after `tools/return-point.sh` (rule 1).
- **Freebuff:** bug hunting and fixing only ([FREEBUFF.md](FREEBUFF.md)), on `fix/...` branches with pull requests.
- **Any other AI** the owner brings in does only the job it was given, on its own branch, through a pull request.
- **Only the owner and Claude touch `main`.** The one backup branch is `backup-return-point`. The older `backup-main-...` branches are history: keep them, don't make new ones.
- The `ai-team` branch keeps the team's notes and logs. If a file there says something different from this file, this file wins.

## The rules
1. **Backup first, always.**
   - In this git repository: make a new branch `fix/<issue-number>-<short-name>` from `main` and work only there. Never edit or push `main` itself.
   - Before anything is merged into `main`: run `tools/return-point.sh vX.Y.Z`. It saves `main` as it is into the one backup branch, `backup-return-point` (one folder per version, each with RETURN-POINT.md saying what changed). No return point, no change to `main`.
   - In a folder that is not a git repository (for example the owner's PC): copy every file you will change into `backup/before-<task>-<YYYYMMDD>/` first.
2. **One bug per change, the smallest fix that works.** No new features, clean-ups, renames or reformatting unless the owner asked.
3. **Never delete files.** Move them into a `backup/` folder instead.
4. **Test before you say it works** (see Testing). If you could not test it, say so plainly.
5. **Write down what you did**: in the issue and in the pull request: what was wrong, what you changed, how you tested.
6. **`main` is the live website.** Only the owner decides what goes on it. Open a pull request and never merge it yourself.
7. **Privacy.** Never commit, upload or post the owner's own projects or games, projects people sent for testing, passwords, keys or tokens. A project sent for testing is used only to fix that bug, then deleted.
8. **ZapWarp style.** No emojis in the ZapWarp interface (use the icon font). New features the owner did not ask for are OFF by default. Every change gets a short dated comment in the code saying what and why.

## Fixing a robot bug (issues labelled `bug-robot`)
1. Pick ONE open `bug-robot` issue that nobody has claimed and comment "Claimed by <your name>".
2. Reproduce it: open the ZapWarp link in the issue, press the green flag, watch the browser console (F12). Write down what you see.
3. Find the cause in the code (`app.html`, `gw-*.js`). Read the code around it before changing anything.
4. On your `fix/...` branch make the smallest fix, with a dated comment.
5. Test it (below): that project works now, and two other projects from the issue list still open and run.
6. Push the branch and open a pull request: the cause, the fix, how you tested, and "Fixes #<issue>".
7. Comment the same summary on the issue. Do not close it; the owner closes it after merging.

## Testing
- Quick: open `app.html` in Chrome (or https://creapter1.github.io/zapwarp/app.html), open the project from the issue, press the green flag, and check the console shows no new red errors.
- With the robot, on your branch: `npm install --no-save playwright@1 && npx playwright install chromium`, then `IDS=<project numbers> DRY=1 node tools/bug-robot/hunt.mjs`. The problem must not show up anymore.

## Where things are
- `app.html`: the whole editor and engine. `gw-*.js`: speed and helper parts it loads. `index.html`: the home page. `docs/`: help pages.
- `tools/bug-robot/hunt.mjs` and `.github/workflows/bug-robot.yml`: the bug robot (runs every hour).
- Branch `backup-return-point`: every older version of `main`, one folder each, with RETURN-POINT.md.
- Branch `ai-team`: the team's notes; `team/claude/PROGRESS.md` is the full change history.
