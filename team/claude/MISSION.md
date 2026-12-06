# MISSION (owner, 6 Dec 16:23): find the hidden things of Scratch / TurboWarp and add them to G-Warp
Goal: the code area feels like Scratch in the small details ("same, but different").

## Done means (checks)
1. While dragging, a gray ghost of the block sits where it will land and the script opens a gap (temporary space),
   for: under a block, above a script, inside a C block's mouth. Test proves the ghost shows and goes away on drop/cancel,
   and the drop result is unchanged.
2. Empty C block (if/repeat/forever) over a script: the ghost shows the 3 choices by position: below a block (nothing
   wrapped), wrap (the blocks under it shown inside the ghost's mouth), above the script (wraps it). Test proves each.
3. More hidden details found and added (each with a test), from a written list.
4. All existing drag/snap tests still pass (t_snap, t_grab, t_undo, t_dragms, t_par, t_par2, t_grabone, t_cwrap).
5. PC build installed; save point; website only if the owner says.

## Progress log
- 16:25 started. Lock taken.
- 17:05 checks 1, 2, 4 done: ghost + gap; empty C = Scratch's mouth rule (below / wrap / wrap all, above = no wrap);
  spot hold (no flicker). t_ghost 12/12, all drag tests pass. Save point 14.
- 17:45 Duplicate like Scratch (from the block down, sticks to the mouse), Alt+drag copy, bump, Delete N Blocks.
  t_dup 10/10, t_bump 6/6. Save point 15.
- 18:40 block switching, comments on blocks (follow, sb3 in/out), Shift+click = definition, folded note title.
  t_switch 9/9, t_bcomment 11/11, t_dup 11/11.
- Checked, already in G-Warp: reporter slot highlight + popped-out reporter, script dropped on a sprite = copy, click a
  reporter = value, rename/delete variables + broadcasts, number fields refuse letters, Ctrl+wheel zoom at the pointer,
  find bar, go to definition, workspace menu (Undo/Redo/Clean up/Add Comment/Delete N Blocks + search).
- Check 3 written list: ghost+gap, mouth wrap, spot hold, Duplicate carry, Alt copy, bump, Delete N Blocks, block
  switching, block comments, Shift+click definition, folded note title. Each has a test.
- 19:55 all 5 checks done. PC v15.69.0zi installed. Save point 16. Website stays v15.70.25 until the owner says.
MISSION COMPLETE (this round). Later ideas: "Rename variable" inside the block dropdowns (Scratch has it there too),
searchable dropdowns everywhere (TurboWarp), Ctrl+Space block search at the pointer.
