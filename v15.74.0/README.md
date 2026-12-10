# ZapWarp

ZapWarp (formerly G-Warp) is a free, fan-made block-coding and game-making app. Connect blocks to make games, animations and interactive stories, draw costumes, and create music – with ZapWarp's own dark electric look and the G-Spark mascot.

It works like Scratch/TurboWarp (same blocks, same project files), but it has its own style. It is in **beta**: keep a backup of important projects.

## Start here

| | |
|---|---|
| **[Open the app](app.html)** | the ZapWarp editor |
| **[Website](index.html)** | the ZapWarp homepage |
| **[Documentation](docs/index.html)** | [getting started](docs/start.html), [FAQ](docs/faq.html), guides, [tutorials](docs/tutorials/index.html), [glossary](docs/glossary.html), [parents & teachers](docs/parents.html) |
| **[Licence (MIT)](LICENSE)** | free to use; see [credits](docs/credits.html) for third-party parts |
| **Rules** | [Terms of Service](docs/terms.html), [Privacy Policy](docs/privacy.html), [Security policy](SECURITY.md) |

**Quick start:** open the app → pick a sprite → drag blocks into the code area → press **Start**. Save often.

## What is in this repository

| Folder / file | What it is |
|---|---|
| `app.html` | the app (the whole editor in one file) |
| `index.html`, `stats.html`, `sitemap.xml`, `gw-stats.js` | the website (they must stay here for the site to work) |
| `docs/` | documentation pages and tutorials |
| `site/` | extra website files |
| `desktop/` | the Windows desktop version (exe build files) |
| `AGENTS.md`, `FREEBUFF.md`, `SECURITY.md` | the rules for every AI agent, the bug hunter's job, and how to report a security problem |
| **[ai-team branch](https://github.com/Creapter1/zapwarp/tree/ai-team)** | the AI team's notes, logs and to-do list ([rules](https://github.com/Creapter1/zapwarp/blob/ai-team/team/ai-team/README.md), [to-do list](https://github.com/Creapter1/zapwarp/blob/ai-team/team/AI-TEAM-TODO.md)) |

## Beta notes

No account is needed. Online project loading, extensions and services you set up yourself may use the internet – read extension warnings and don't type private information. Children under 13 should ask a parent or guardian before sending anything online.

## AI team

<!-- 9 Dec 2026 (Claude, owner: "synchronize the rules and everything"): the team as it is now; the same as AGENTS.md and FREEBUFF.md. -->
Creapter1 owns every decision and approves every release. **Claude** leads the AI team (features, website, docs, tests). **Freebuff** only hunts and fixes bugs, on `fix/...` branches with pull requests. Only the owner and Claude (when the owner asks) change `main`; the one backup branch is `backup-return-point`. **Every AI reads [AGENTS.md](AGENTS.md) first**, and Freebuff also reads [FREEBUFF.md](FREEBUFF.md). Team notes and logs live on the [ai-team branch](https://github.com/Creapter1/zapwarp/tree/ai-team). Nothing goes live until the owner says so. More: [Meet the AI team](docs/team.html).

## Licence and independence

The code in this repository is released under the **[MIT License](LICENSE)**. Third-party extensions may have their own creators and licences – check each one before redistributing. ZapWarp is an independent fan project and is **not** made by or connected to Scratch, the Scratch Foundation, MIT, TurboWarp or PenguinMod.
ZapWarp's own code is MIT licensed (see LICENSE). Libraries, fonts and extensions made by others keep their own licenses: see the [Credits](docs/credits.html) page. The name, logo and mascots are not covered by the MIT License: see [brand/TRADEMARK.md](brand/TRADEMARK.md).
