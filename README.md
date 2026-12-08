# G-Warp return points

This branch is the ONE place where backups of the website (the `main` branch) live. It replaces the old `backup-main-*`
branches (one branch per version was too many).

- Every folder (`v15.70.18`, `v15.70.19`, ...) is a complete copy of `main` at that version.
- Every folder has a `RETURN-POINT.md`: which commit it was, the date, and **everything that changed in that version**.
- [INDEX.md](INDEX.md) lists all of them, oldest first.

## Go back to a version
1. Pick the folder in INDEX.md.
2. Copy all of its files over the files of `main` (leave files `main` has that the folder does not).
3. Test the website, and push to `main` only when the owner says so.

## Every AI: make a return point BEFORE every change to main
Run this from the repository folder (Git Bash works on Windows):

    tools/return-point.sh vX.Y.Z

It copies `main` as it is right now into a new folder here, writes its RETURN-POINT.md from the commit messages, adds a
line to INDEX.md and pushes this branch. It does not touch `main` or your files. **No return point = no change to main.**
Never delete or rewrite folders here; only add new ones.
