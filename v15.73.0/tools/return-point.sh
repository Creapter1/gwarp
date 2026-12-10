#!/bin/bash
# tools/return-point.sh vX.Y.Z            (Git Bash on Windows works too)
# Saves the website (main) AS IT IS NOW into the ONE backup branch "backup-return-point", in a new folder named vX.Y.Z,
# with RETURN-POINT.md listing everything that changed since the previous return point. Run it BEFORE you change main.
# It never touches your files or main; it only adds a folder to backup-return-point.
set -e
V="$1"; [ -n "$V" ] || { echo 'usage: tools/return-point.sh vX.Y.Z'; exit 1; }
git fetch -q origin main backup-return-point
TMP=$(mktemp -d); export GIT_INDEX_FILE="$TMP/index"
git read-tree origin/backup-return-point
if git ls-files --error-unmatch "$V/RETURN-POINT.md" >/dev/null 2>&1; then echo "$V is already a return point: pick a new name (for example $V-b)"; exit 1; fi
git read-tree --prefix="$V/" origin/main
PREV=$(git show origin/backup-return-point:INDEX.md | grep -o '| [0-9a-f]\{7,\} |' | tail -1 | tr -d '| ')
SHA=$(git rev-parse --short origin/main); DATE=$(git log -1 --format=%ad --date=short origin/main)
{ echo "# Return point $V"; echo; echo "- Saved from: main at commit $SHA ($DATE)"; echo "- What it is: $(git log -1 --format=%s origin/main)"; echo
  echo '## How to go back to this version'; echo 'Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.'; echo
  echo '## Everything that changed in this version'; echo
  git log --reverse --format='### %s (%h, %ad)%n%n%b' --date=short ${PREV:+$PREV..}origin/main | grep -v '^Co-Authored-By\|^Claude-Session' ; } > "$TMP/note.md"
git update-index --add --cacheinfo 100644,$(git hash-object -w "$TMP/note.md"),"$V/RETURN-POINT.md"
{ git show origin/backup-return-point:INDEX.md; echo "| $V | $DATE | $SHA | $(git log -1 --format=%s origin/main | sed 's/|/-/g') |"; } > "$TMP/index.md"
git update-index --add --cacheinfo 100644,$(git hash-object -w "$TMP/index.md"),INDEX.md
C=$(git commit-tree $(git write-tree) -p origin/backup-return-point -m "Return point $V (main at $SHA)")
git push origin "$C:refs/heads/backup-return-point"
rm -rf "$TMP"; echo "Saved: backup-return-point/$V (main at $SHA)"
