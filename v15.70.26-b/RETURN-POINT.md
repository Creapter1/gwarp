# Return point v15.70.26-b

- Saved from: main at commit 25ea294 (2026-12-08)
- What it is: Bug robot (every hour) + rules for every AI agent + one backup branch

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### Bug robot (every hour) + rules for every AI agent + one backup branch (25ea294, 2026-12-08)

- .github/workflows/bug-robot.yml + tools/bug-robot/hunt.mjs: every hour GitHub's own computers
  open random shared Scratch projects in this repository's G-Warp, run each for a few seconds
  (green flag, a key, a click) and file ONE issue per new kind of problem (label bug-robot):
  errors, freezes, projects that do not open, unsupported blocks. The same problem again only
  updates that issue's count; a closed issue that comes back is reopened. Free on public repos.
- AGENTS.md: the rules Freebuff, Codex and every other agent read first: backup before editing,
  one smallest fix per bug, never delete, test, write down what was done, never touch main.
- tools/return-point.sh: saves main into the one backup branch (backup-return-point) before any
  change to main; that branch now holds every old backup-main version as a folder with its notes.


