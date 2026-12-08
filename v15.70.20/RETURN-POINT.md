# Return point v15.70.20

- Saved from: main at commit 9bdc86c (2026-12-01)
- What it is: G-Warp v15.70.20 on the website (owner request): stage 3.0 speed + Scratch parity fix

## How to go back to this version
Copy every file in this folder over the files of main (keep files main has that this folder does not), then test the website before pushing.

## Everything that changed in this version

### G-Warp v15.70.20 on the website (owner request): stage 3.0 speed + Scratch parity fix (9bdc86c, 2026-12-01)

- Scratch parity: a variable with the same name as an input of its My Block
  ("Set P1 (x1)" does "set [x1] to (x1)") now sets the variable, like Scratch
  (G-Warp set the input). Found in GTA ONLINE; its 3D points now move.
- gw-fast.js stage 3.0: small My Blocks written in place, call inputs as made
  code, variable homes kept per sprite, "contains" and typed "set" text made,
  pen and x/y position as made code, list adds keep Scratch's 200,000 limit.
- My Blocks inside each other: no 128 limit (Scratch: none); key scripts work
  before the green flag and after Stop; trophy card off the sprite list.
- Fair test (Turbo off, 30 FPS, 7 runs, middle value): every bench40 row
  G-Warp (lists 0.021 s vs TurboWarp 0.048, text 0.023 vs 0.057).
- Whole test list passed (ai-team VS-TURBOWARP.md Table 10). Old main kept on
  backup-main-v15.70.19.


