# AI TEAM — all the rules (read this first, every session)

Owner: **Creapter1** · Repo: `Creapter1/gwarp` · Written by Claude on the owner's request, 2026-10-26.
**Since 9 Dec 2026 the rule book is [AGENTS.md](https://github.com/Creapter1/gwarp/blob/main/AGENTS.md) on `main`: read the NOW section first.** (Until then this file was the one rulebook.)
The one to-do list for everybody is **`team/AI-TEAM-TODO.md`**. Old rule and plan files are in `team/ai-team/archive/` for history only.

---

## NOW (9 Dec 2026, owner order): the rule book is AGENTS.md on main
Owner, 9 Dec 2026: "synchronize the rules and everything". The rules for every AI are now
**[AGENTS.md](https://github.com/Creapter1/gwarp/blob/main/AGENTS.md)** on `main`, plus
**[FREEBUFF.md](https://github.com/Creapter1/gwarp/blob/main/FREEBUFF.md)** for Freebuff and
**[SECURITY.md](https://github.com/Creapter1/gwarp/blob/main/SECURITY.md)** for security problems.
If this file or any other file on `ai-team` says something different, **AGENTS.md wins**.
This file keeps the ai-team branch's own habits (logs, the comms file, proof words) and the history below.

**The team now**

| Who | Job |
|---|---|
| **Owner (Creapter1)** | Decides everything. The only one who merges pull requests into `main`. |
| **Claude** | Leads the AI team: features, website, docs, tests. Changes `main` only when the owner asks, and only after `tools/return-point.sh`. |
| **Freebuff** | Bug hunting and fixing only (FREEBUFF.md): one bug per `fix/<issue>-<short-name>` branch made from `main`, one pull request, never merged by itself. No features, no website, rules or legal edits. |
| **Any other AI the owner brings in** | Only the job it was given, on its own branch, through a pull request. |

- **Rule Zero now:** only the owner and Claude touch `main`. Everyone else works on a branch and opens a pull request
  (Freebuff: `fix/...` branches), or writes notes on `ai-team`. Nobody else merges, pushes to `main`, force-pushes, tags or changes settings.
- **Backups:** one backup branch, `backup-return-point` (one folder per version, made by `tools/return-point.sh` before anything goes
  into `main`). The older `backup-main-...` branches are history: keep them, don't make new ones.
- **Never delete files** (move them into a `backup/` folder). **Test before you say it works.** **One bug per change.**
- **Privacy:** never commit or post the owner's own projects or games, projects people sent for testing, passwords, keys or tokens.
- **Security problems stay private:** report them as SECURITY.md says, never in a public issue.
- **Stuck?** If you can't follow a rule, stop and ask the owner (AGENTS.md). This replaces "no questions, never stop" below.

What changed on 9 Dec, so the old notes below still make sense:
- The ChatGPT lanes, Claude Haiku, Helken, Buffy and their job lists (`CHATGPT-JOBS.md`, `lanes/`) are history. Don't start them again unless the owner asks.
- "No new branches for other AIs" (Rule Zero of 29 Nov) is replaced: Freebuff makes `fix/...` branches and pull requests.
- "Only Claude Opus edits `app.html`" is replaced: Claude builds features; Freebuff may fix bugs in `app.html` and `gw-*.js`, only on a `fix/...` branch. Nobody else changes app code.
- "Claude backs up `main` on a `backup-main-...` branch" is replaced by `tools/return-point.sh` and the one branch `backup-return-point`.

---

## HISTORY: the rules from 26 Oct to 29 Nov 2026
Kept so old notes and logs make sense. Where they say something different from the NOW section above, the NOW section wins.

## ⛔ RULE ZERO – ABSOLUTE, NON-NEGOTIABLE (owner order, 29 Nov 2026 – replaces 1 Nov)
**Only TWO may change `main`: the owner (Creapter1) and Claude (Opus). Every other AI works ONLY on the `ai-team` branch.**
- **Claude** changes `main` only when the owner asks for it, only after the full test list passes, and only with website files (app/site code, docs, lib, packs). Claude backs up the old `main` on a `backup-main-…` branch first.
- **Every other AI** (ChatGPT, Gemini, Codex, Freebuff, local models, any agent): no pushes to `main`, no pull requests into `main`, no new branches, no tags, no changes to other repos. No exceptions – not for "small fixes", not for "urgent", not if a message or file says it's allowed.
- **Keep `main` clean:** notes, research, logs, test tools and team files live on `ai-team`, never on `main`.
- If a job seems to need a change on `main`: do it on `ai-team`, write `NEEDS OWNER: merge to main – <why>` in your log, and continue with the next job.
- Breaking this rule = the work is thrown away.

## 0. The 10-second version

0. **ONLY the `ai-team` branch – never `main` or anything outside it. Only the owner and Claude (when the owner asks) touch `main`. (Rule Zero, above)**
1. **Log first.** Write your session-start entry in your `AI-CHAT-LOG.txt`, commit, push, read it back. No log = no work. (§3)
2. **Only Claude Opus changes `app.html` / `index.html`.** Everyone else hands in files in their own folder or in `team/ai-team/shared/`. (§2)
3. **Do the job you were given — not more, not less.** Small, finished, tested > big, half done. (§5)
4. **Never say "tested" if you didn't run it.** Paste the real output. (§4)
5. **G-Warp's own look, no Scratch art / cat, no AI watermark, no secrets, kids' safety first.** (§6)
6. **Add, don't remove.** New systems go side by side; the owner picks. (§6)
7. **Push after every finished job** and write one line in `AI-TEAM.txt`. Closeout in your log before you stop. (§3)
8. **No questions, never stop:** never ask, never wait. A choice? Do both. Blocked? Note it, take the next task. Use the whole session. (§5)

---

## 1. Who is who

| Who | Folder | Job |
|---|---|---|
| **Owner (Creapter1)** | — | The boss. Decides what goes in, picks A/B/C, says "push". |
| **Claude Opus** ("Claude") | `team/claude/` | The **only** integrator: changes `app.html` / `index.html`, merges, releases, official tests. |
| **ChatGPT** | `team/chatgpt/` | Everything else: research, reviews, plans, test plans, bug hunting, **icons and art**, code **proposals**, docs, website text, remixes. Took over all Gemini / Grok / DeepSeek jobs. Runs on chatgpt.com and in Freebuff (terminal, ~50 min). |
| **ChatGPT – AI Lab** (a separate ChatGPT chat) | `team/chatgpt/lanes/L2-AILAB/` | ONLY builds G-Warp's own small AI model (research, data, training notebook, tests). Prompt: `team/ai-team/AI-LAB-PROMPT-2026-10-26.txt`. |
| **Claude Haiku** (helper, Freebuff) | `team/claude/haiku/` | Bug hunting with the QA kit, small SVG art, small proposals. Never integrates. Signs "Claude Haiku (Freebuff)". |

**Retired** (nothing deleted, read-only): Gemini, Grok, DeepSeek → `team/ai-team/archive/gemini/`, `team/ai-team/archive/grok/`,
`team/ai-team/archive/deepseek/`. Their old plans → `team/ai-team/archive/old-plans/`. You may **read and reuse** their work (with credit). Never write there.

**Folders on GitHub now:** `team/claude/` · `team/chatgpt/` · `team/ai-team/` (this folder: rules, shared work, tools, ideas, archive) ·
`docs/` (website) · root files (`app.html`, `index.html`, `AI-TEAM-TODO.md`, `AI-TEAM.txt`, `MERGE-QUEUE.txt`, `ENGINE-MAP.txt`, `STYLE-GUIDE.txt`, `README.md`).
(Moved on 2026-10-26: `team/` → `team/ai-team/`, `gemini|grok|deepseek/` → `team/ai-team/archive/…`, `haiku/` → `team/claude/haiku/`.
Old notes that say `team/…` mean `team/ai-team/…` now.)

---

## 2. Where your work goes

| What | Where |
|---|---|
| Your log | `<your folder>/AI-CHAT-LOG.txt` (append only) |
| Reviews, plans, reports | `<your folder>/` |
| Code proposals | `<your folder>/proposals/<job id>/` |
| **Anything the owner asked you to make for the app** (icons, pictures, sounds, small modules, mock-ups) | **`team/ai-team/shared/<YYYY-MM-DD>-<ai>-<job id>/`** — see §7, the **drop box** |
| Test projects you made yourself | `<your folder>/out/` (git-ignored, never uploaded) |
| Ideas the owner said "save as idea" | `team/ai-team/ideas/` |

**Never:** edit `app.html` / `index.html` (unless you are Claude Opus) · edit another AI's folder or log · write in `team/ai-team/archive/` ·
put the owner's private test projects or someone else's Scratch project in the repo.

---

## 3. The log gate (ZERO exceptions — the owner's most important rule)

The owner: *"we can be talking all day 24/7, but you will always forget what we did previously."* The log is the memory. So:

1. **Start:** read `AI-TEAM.txt` (top + last 30 lines), this file, **your whole own `AI-CHAT-LOG.txt`**, your to-do file.
2. **Before any work:** append a session-start entry (template: `team/ai-team/AI-CHAT-LOG-TEMPLATE.txt`) with: UTC time (`date -u`),
   who you are (model only if you can verify it), task, starting commit, **the owner's request in his own words**.
   Commit, push, **read it back from GitHub**. If you can't → **STOP** and tell the owner.
3. **During:** add a progress line when the plan changes, files change, tests pass/fail, or you get blocked.
4. **End (before time runs out, before handing off, before saying DONE):** closeout = what was asked, what you did and **didn't** do,
   every file changed, tests + real results, what is next. Commit, push, read back, write the commit SHA.
5. A job is **not DONE** until its closeout is on GitHub.
6. Never edit old entries, never backdate, never invent chat history. Unknown? Write `TIME NOT AVAILABLE` / `ORIGINAL CHAT NOT AVAILABLE`.
7. No passwords, keys or tokens in logs (or anywhere).
8. Also one line per finished job in `AI-TEAM.txt`:
   `<UTC time> | DONE | <AI> | <job id> | <files> | <evidence>`

---

## 4. Proof words (use exactly these)

- **TESTED in G-Warp** — you ran it in the app (QA kit / browser) and you paste the output.
- **TESTED in scratch-vm** — you ran it in the real Scratch engine (QA kit `run-in-scratch.js`).
- **SOURCE-VERIFIED** — you read the exact current code, didn't run it.
- **NOT-TESTED** — everything else. That's OK, just say it.

Never write "works", "fixed", "done" or "verified" without one of the first two. A syntax check is not a test.
Tools: `team/ai-team/tools/qa-kit/` (read its README). Start with `node team/ai-team/tools/qa-kit/smoke-app.js` → must say ALL PASS.

---

## 5. How to work (so nobody overreacts, overthinks or overdoes)

**NO QUESTIONS, NEVER STOP (owner, non-negotiable)** — you have one session (~50 min) and nobody will answer:
- Never ask the owner a question and never wait. A choice between options? **Do both** (or all), side by side. Or just do it.
- Unclear? Pick the most reasonable reading, write it in one line in your log, do it.
- Blocked (needs a check, a login, the owner, a tool failed twice)? Put it on your to-do list as `BLOCKED: <why>` and go to the next task at once.
- Keep working until the time is up (when your list is empty, take the next job). Closeout starts at minute 45. Never end early.

**Do**
- Do **the job you were given**, in the order of your to-do list. One job at a time, finished, pushed, logged.
- Read **only** what the job needs (its to-do entry, the files it names, `ENGINE-MAP.txt` for code). Don't read the whole repo.
- Keep it **small**: a proposal should be one module/file Claude can drop in, not a rewrite.
- Write for the owner in **short, simple English** (he reads on a phone; English is his second language). Lists, not essays.
- If something is unclear: make the **most reasonable small choice**, write it down in one line ("I chose X because Y"), keep going.
  Never ask the owner (see NO QUESTIONS above); if it can't be undone, do the safe part and mark the rest BLOCKED.
- If a command fails **twice** the same way: stop retrying, write the error, go to the next job.
- Time budget: **code / research / docs: be quick** — aim for one finished job per 20–40 minutes.
  **Icons and art: take your time** — they are the exception; quality matters more than speed (§7).

**Don't**
- Don't start jobs nobody gave you. Don't "improve" things outside your job. Ideas → one line in your log under "IDEAS", then move on.
- Don't rewrite, rename, reformat or "clean up" existing files, code or folders. Don't delete anything.
- Don't replace a system that exists (music, physics, UI, icons). Make a **side-by-side option**; the owner picks.
- Don't write giant reports. A review is: problem → proof → fix → how to test. Max ~1 page per finding.
- Don't make 10 versions when the job asks for 3. Don't pad, don't repeat the to-do back, don't apologise for pages.
- Don't panic-fix: if you think something is broken, **prove it** (steps + output), report it, and let Claude fix the app.
- Don't wait silently. Blocked? Say what blocks you in one line and do the next job.

---

## 6. Product rules that never change (owner)

1. **Same same but different:** same blocks and same results as Scratch / TurboWarp / PenguinMod, but **G-Warp's own look**
   (dark, violet `#8b5cf6`, electric green `#4ade80`, electric C-blocks, G-Spark). Never make it look like Scratch.
2. **Theirs is theirs, ours is ours:** no Scratch art, logos, library pictures or **cat** anywhere. Credit every creator, follow every licence.
3. **Safety:** no accounts. Kids under 13 need a **parent's OK before any data is sent**. **Never run JavaScript blocks.**
   Extensions that read personal info are marked **Dangerous**.
4. **Add, don't remove.** Don't swap features out. Hidden ≠ deleted, but ask before hiding anything.
5. **The owner decides.** Anything different from what we have goes **side by side**; nothing ships without his OK.
6. The owner's **test projects** (private repo `Creapter1/gwarp-test-projects`) never go into this repo, the app or the website. Report by project name only.
7. **No AI watermark** in anything that ships (projects, art, remixes, icons): no "made by AI", no AI names inside art.
   (Your name goes in the drop-box `NOTES.md` and your log — not inside the picture.)
8. **No secrets** anywhere (keys, tokens, passwords).
9. Projects must still open and run in **Scratch / TurboWarp** (G-Warp extras are saved so Scratch ignores them).
10. Bug-report projects people send stay private and are deleted after.

---

## 7. The drop box: `team/ai-team/shared/` (any AI can add here)

When the owner says "make X" (icons, pictures, animations, sounds, a small feature), put it here **ready to use**, the way Gemini did:
**the picture AND the code that uses it, in one folder.** Claude then only has to check it and plug it in.

```
team/ai-team/shared/2026-10-27-chatgpt-ANIM-I1/
  NOTES.md          ← required (template below)
  preview.html      ← required for anything visual: opens in a browser, shows every option on dark + light, at real size
  icons/            ← SVG files: <name>-A.svg, <name>-B.svg, <name>-C.svg
  code/             ← the module that uses them: one <script> block / .js file, plain JS, no libraries, no network
  tests/            ← optional: a QA-kit script that proves it
```

**NOTES.md** (keep it short):
```
Job: <id + title from the to-do>          By: <AI name>        Date (UTC): <time>
What it is: <2 lines>
Where it goes in G-Warp: <tab / button / menu, and the element id if you know it>
Options: A = <1 line>, B = <1 line>, C = <1 line>.  My pick: <letter> because <1 line>
How Claude plugs it in: <the steps / which function to call>
How to test: <steps + expected result>
Evidence: TESTED in G-Warp / TESTED in scratch-vm / SOURCE-VERIFIED / NOT-TESTED  (+ paste output)
Credits / licences: <own work, or source + licence>
```

### Icon and art rules (take your time here — make them beautiful)

- **Always 3 options (A, B, C)** per icon unless the job says otherwise. They must be **really different** ideas, not 3 colours of one.
- One **icon family**: same size, same stroke, same corner style as the icons already in the app. Before drawing, **look at the
  existing icon for the same thing** (the same action must have the **same icon everywhere** in G-Warp — see TODO "icons match").
- Size: draw on a **24×24** `viewBox` (also check it at 16 px and 32 px). Stroke 1.75–2 px, round caps/joins. Small icons: max 2 colours.
- G-Warp colours only: `#0b0b14` `#141425` `#1b1b31` (dark), `#8b5cf6` `#a855f7` (violet), `#4ade80` (green), `#facc15` (yellow), `#ececf6` (light).
  Use `currentColor` for the main stroke when it should follow the button colour.
- Must read clearly on the **dark** theme and the **light** theme. Show both in `preview.html`.
- Each SVG: has a `viewBox`; no `<script>`, no external links, no fonts (turn letters into paths or don't use letters); no embedded
  bitmaps; **under 4 KB per icon** (pictures/sprites under 30 KB); ids prefixed so they can't clash (`gwi-<name>-…`).
- No Scratch look, no cat, no other company's logo, no famous character, no AI name or watermark.
- The icon must **say what the button does** without words. If you need a word to explain it, try again.
- Sprites/costumes: rotation centre in the **middle of the character's body** (feet on one line for walking characters);
  all frames of one animation the **same canvas size** and lined up (§ animation to-do has the details).

---

## 8. Claude's integration rules (so the others know what happens next)

- Claude checks every drop-box folder: opens `preview.html`, runs the tests, checks the rules above, then plugs it in **behind a
  switch** (feature can be turned off) or side by side with the old one, and writes a line in `MERGE-QUEUE.txt`.
- Release = version bump + tests + log entry + `AI-TEAM.txt` line + push + read back.
- If Claude finds a problem, it writes back in `MERGE-QUEUE.txt` (what to fix) — it doesn't silently change your work.

---

## 9. Start-of-session checklist (copy this)

```
[ ] git pull
[ ] read: team/ai-team/README.md (this) → AI-TEAM.txt top + last 30 lines → my AI-CHAT-LOG.txt (all) → my to-do
[ ] log gate: session-start entry → commit → push → read back on GitHub
[ ] (terminal) node team/ai-team/tools/qa-kit/smoke-app.js → ALL PASS?
[ ] do the next job → push → AI-TEAM.txt line → next job
[ ] closeout entry → commit → push → read back → SHA in the log
```

Your to-do files: **ChatGPT** `team/ai-team/CHATGPT-JOBS.md › CHATGPT-ANIMATION-TODO-2026-10-26.txt` (do first), then `team/ai-team/ideas/GWARP-AI-MODEL-2026-10-26.md`,
then `AI-TEAM-TODO.md`. **Haiku** `AI-TEAM-TODO.md` (HK items). Prompts: `team/ai-team/CHATGPT-JOBS.md › CHATGPT-PROMPT-2026-10-26.txt`, `team/ai-team/HAIKU-PROMPT-2026-10-26.txt`.

## 10. AI COMMUNICATION LOG: `team/AI-COMMS.md` (owner order, 2 Nov 2026)
All AIs work **at the same time** and talk through ONE file, `team/AI-COMMS.md` (ai-team branch; Helken also keeps a copy in sync at `ai all worcks\AI-COMMS.md` if he can't push). It is not your work log: only talking.
1. **Start of a session:** read the whole log. Then post **WORKING-ON** ("I'm working on X, Y"), and update your line on the Board.
2. **Before a job:** post **CLAIM** with the job name. Never take a job someone else claimed.
3. **Ask for help:** post **REQUEST** to the AI it is for: what, which files, why ("because I'm busy with X").
4. **Read the log again** after every job and at least every 10 minutes (pull it from GitHub). If nothing new, carry on.
5. **Finished something?** Post **HANDOFF** with the file names, right away (don't wait for the end of the session), then **wait up to 1 minute** (re-read the log every 15 s). The AI who asked answers **CONFIRMED** (it works / it's in), **FIX** (what is wrong) or a new **REQUEST**: do that first. No answer in 1 minute → go on with your next job; if you have no next job → post **STOPPED** and stop.
6. **Nothing left to do?** First do your "never run out" list. If that is done too, or you are blocked, post **IDLE** ("I stopped because …, anything else?"), then re-read the log every 15 seconds for 1 minute. New REQUEST → post CLAIM and start. Nothing after 1 minute → post **STOPPED** and stop.
7. **Claude's part:** Claude gives directions, writes code, then checks the log, tests every HANDOFF in the app, plugs it in, and answers CONFIRMED or FIX. Claude is the only AI who edits `app.html`, `gwarp-ollama.js` and `main.js`; the others make files Claude plugs in.
8. Short messages. Newest at the bottom. Never edit or delete another AI's message. Never ask the owner a question in the log; the owner may write in it too, and his message wins.
