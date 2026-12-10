# Return point v15.74.0

- Saved from: main at commit b7e0a7c (2026-12-10)
- What it is: Merge pull request #39 from Creapter1/claude/song-variety-1210

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### v15.74.0: Song maker variety (Surprise me picks every part, new sounds, patterns and 34 melodies) (8167aed, 2026-12-10)

- Surprise me picks the melody, backing, bass and drums each on its own, with their patterns and fills; no pick repeats from one click to the next.
- New sounds: 10 backing, 5 bass, Chip Lead, 4 drum kits plus bongos and tambourine; 12 backing, 7 bass and 10 drum patterns.
- 34 new melodies (148 in all), grouped as Mood · Style in the melody list.
- Pattern box at the top of the Backing, Bass and Drums lists (starts on Style's own).
- Old songs play the same notes. Website: melody counts 114 -> 148, changelog entry, roadmap/changelog 'next update' sections marked as out now.

Tests: t_b 27/0, loop2 42/42, abc3 36/0, motifs PASS, themes 16/16, fit 131/0, cycles same as base, t_mon PASS, t_songvar 23/23 (also on this build), t_rename 17/0, t_lists 10/0, t_polish 25/0, t_app2 32/0, site check ALL PASSED.


### Merge pull request #39 from Creapter1/claude/song-variety-1210 (b7e0a7c, 2026-12-10)

v15.74.0: Song maker variety
