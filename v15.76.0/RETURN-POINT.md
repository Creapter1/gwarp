# Return point v15.76.0

- Saved from: main at commit 61c8bde (2026-12-11)
- What it is: Merge pull request #43 from Creapter1/claude/v1576-1211

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### v15.76.0: Song maker as its own tool (shared files, own window, new melodies arrive by themselves) (bbb90b5, 2026-12-11)

- The Song maker moved out of app.html, unchanged, into gw-songmaker.js + gw-song-library.js (version 1: 148 melodies and the song data) + gw-instrument-studio.js, with one host API (GW_SONG_HOST). app.html loads them at the same place and order.
- songmaker.html: the Song maker in its own window (button next to its ?), a song saved there goes into the project.
- songmaker/gw-song-library.js: the online library. A newer version adds new melodies (only new ids) the next time the app starts, cached for offline use. Old songs play the same notes.
- Docs: changelog entry, Sounds page lines about the own window and new melodies.

Tests: regression = base (t_b 27/0, loop2 42/42, abc3 36/0, motifs, themes 16/16, fit 131/0, cycles 83/83 83/83 58/60 157/159 69/72, t_mon); t_songmod 22/0 (web build: 20/2, only its exact untagged script-src string checks; 22/0 with the ?v= tags stripped), t_songvar 23/23, t_app2 32/0, t_ux 27/0, t_compat 57/0; site check ALL PASSED.


### Merge pull request #43 from Creapter1/claude/v1576-1211 (61c8bde, 2026-12-11)

v15.76.0: Song maker as its own tool
