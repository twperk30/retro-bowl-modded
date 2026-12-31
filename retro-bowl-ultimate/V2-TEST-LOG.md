# Version 2.0 development and test log

Build `2.0.0-rc.1` · December 31, 2026 · [tested commit](https://github.com/twperk30/retro-bowl-modded/commit/52c15c5cb8bf94e558415de07ff698e407a4de88)

Development only. No merge, release tag, Pages deployment or production update.

[Commits](https://github.com/twperk30/retro-bowl-modded/commits/dev-2.0/) · [Changes from Patch 38](https://github.com/twperk30/retro-bowl-modded/compare/fa7a009e33e33ce3821675b870960a35a3b8ae94...dev-2.0)

## What changed

- NFL ratings use skill, power, speed and stamina on a 1–99 scale. Position weights determine OVR. Existing overalls anchor the migration. Attribute components are game estimates from prior ratings. No external attribute data was imported. College retains 1–10 skills.
- Drafted rookie profiles use a 65–80 starting range. Player careers use scouting, college results, competition, available awards, consistency and tracked injuries. Earlier untracked injuries cannot be reconstructed.
- Progression retains training points. Regression and retirement vary by position. Unsigned players re-entering the market after the draft get a fresh season line.
- Gameplay changes cover line interceptions, WR catch reach, rated tackle assists, impact feedback, ball and pylon position, late-half calls, timeouts, extra points and pre-snap button recovery.
- College Legends opens on college honors from the shared league panel. Historical entrants are optional. The main menu has Updates and Game Mechanics. Add future entries at the top of the updates list in game/js/menu.js.

## Automated checks

Run from the repository root with Node 24.

```sh
node retro-bowl-ultimate/tests/career-renewal.cjs
node retro-bowl-ultimate/tests/v2-ratings.cjs
node retro-bowl-ultimate/tests/v2-field.cjs
```

| Check | Result |
| --- | --- |
| Changed gameplay and UI scripts | Syntax passed |
| Renewal, market return, failed write rollback | Passed with simulated offseason and storage |
| Opening OVR and repeat migration | All 768 verified |
| Position weights, draft range, user prospect, development points | Passed |
| 32-team league using the box-score engine | Six complete seasons and offseasons passed |
| Existing career migration and next simulated week | Passed locally. No private fixture included |
| Both goal directions, corner and out-of-bounds cases | Isolated checks passed |
| Pre-snap recovery, fourth-down clearance, kneel, spike | Mock controls passed at 844×390, 667×375 and 1024×768 aspect ratios |
| Timeout-aware kneel choices, PAT curve, impact, catch reach, line contacts | Targeted checks passed |
| Legends seeding, honors and guide navigation | Passed with test data and a mock DOM |

## Remaining device checks

The local Chromium executable was unavailable. No end-to-end browser or physical iPhone run has passed yet. The tests above use isolated game modules, not the full game renderer.

- [ ] On an iPhone in Safari and home-screen mode, navigate all guide pages, return to the menu and open College Coach → League → NFL → Legends. Toggle historical entrants, reload and inspect the next class.
- [ ] In disposable slots, import existing college and NFL careers. Check ratings, stats, team, contracts and awards after save, reload, export and re-import.
- [ ] Play both directions through goal-line contact and a near miss, then inspect replay, scoreboard, scoring credit and next possession.
- [ ] Try multiple drives, both fourth-down decision screens and late-half clock options. Confirm no phantom sacks, duplicated attempts or touch conflicts.
- [ ] Check manual kicks, simulated extra points, passing, catching, tackle frequency and impact animation in college and NFL. Check online play remains unaffected.
- [ ] Verify site links and the production rollback target before a separately authorized deployment.
