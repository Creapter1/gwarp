# Security policy

Last updated: December 9, 2026

ZapWarp is a free fan project, made by Creapter. Many of the people who use it are children, so security problems matter. Thank you for helping keep it safe.

## How to report a security problem

**Please report it privately. Do not open a public issue, pull request or discussion about it.**

1. Use GitHub's private report form: on this repository, open the **Security** tab and press **Report a vulnerability** (direct link: https://github.com/Creapter1/zapwarp/security/advisories/new). Only the owner can see the report.
2. If you can't use that form, open a public issue that only says "I found a security problem, please contact me". Put no details in it.

Please include:

- what the problem is and what someone could do with it;
- the steps to make it happen (a small test project helps, if one is needed);
- the page, file or feature, and the ZapWarp version if you know it;
- your browser and its version.

Never put real passwords, keys or tokens in a report, and never send someone else's personal information.

We will reply as soon as we can, keep you updated while we work on a fix, and credit you in the fix notes if you want. There is no paid bug bounty.

## Supported versions

Only the current version is supported: the live website (https://creapter1.github.io/zapwarp/), which is the `main` branch of this repository. Older versions are not fixed separately.

## In scope

- The website pages: `index.html`, `stats.html` and everything in `docs/` and `site/`.
- The editor: `app.html`, the `gw-*.js` files and the other scripts it loads from this repository.
- Opening projects: `.sb3`, `.pmp` and other project files, and "Load a project from the web" (Scratch, TurboWarp and PenguinMod links). For example, a project, title or file that runs code or changes the page when it shouldn't.
- The home page's Random Scratch projects strip and Bug Hunter board.
- Extension safety labels and warnings (Safe, Moderate, Dangerous, and Unverified from the next update): an extension that gets past them, or a label that is wrong.
- Cloud variables and LAN rooms: sending data without asking, or more data than the page says.
- The visit counter (`gw-stats.js`): for example, a way to store anything other than counts, or to read or change data you shouldn't.
- The bug robot (`.github/workflows/bug-robot.yml` and `tools/bug-robot/`): for example, a Scratch project that could make the robot leak its GitHub token or post harmful content.

## Out of scope

- Problems in Scratch, TurboWarp, PenguinMod, GitHub, Firebase or other services. Please report those to them.
- The code of extensions made by other people. Report it to the extension's maker. (A wrong ZapWarp safety label is in scope.)
- Attacks that need someone's computer or browser to be already hacked.
- Denial of service, load tests and spam.
- Reports from automatic scanners that don't show a real problem.

## Rules for testing

- Only test with your own projects and your own browser.
- Don't access, change or delete anyone else's data, and don't change the public visit counter.
- Don't attack or overload ZapWarp, Scratch, TurboWarp or any other service.
- Don't post details of a problem in public until it is fixed and the owner says it's OK.

## More

- How ZapWarp handles data: [Privacy Policy](docs/privacy.html)
- Safety tips: [Safety + privacy](docs/safety.html)
- Rules for using ZapWarp: [Terms of Service](docs/terms.html)
