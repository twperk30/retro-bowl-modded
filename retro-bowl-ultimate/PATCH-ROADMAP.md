# Universal football updates
Target: active offline college **and** NFL careers and coach/franchise modes. Shared gameplay features should work for both sides; test online separately. Keep save compatibility and existing roster data.

## Patch 30 — shared match form (implemented)
- Read existing morale (attitude) and condition for temporary skill/contact/pace modifiers.
- Match-local, decaying momentum from resolved gains, stops, touchdowns and confirmed interceptions.
- Per-player workload on resolved live scrimmage plays, with extra carrier load, stamina-dependent cost, rest and halftime recovery. Temporary modifiers only.
- Automated mocked-engine tests: college and NFL permutations, duplicate interception, halftime, rest, online/practice isolation and save-map integrity.
- Still needs a live iPhone/browser game test. Special teams, incomplete-pass workload, simulated games and new morale screens are not changed by this patch.

## Patch 31 — shared pressure, traits and wind (implemented)
- Real nearby rushers affect release power and placement; elite QB skill reduces pressure impact.
- High ratings give position-specific live advantages in both leagues (e.g., power back, sure hands, ball hawk, pass pro). Existing gem system is unchanged. No permanent save trait or new UI yet.
- Stable crosswind in active rain/snow affects passing and kick aim. Native wet-ball drops are unchanged; simulated kicks and clear-weather wind are not changed.
- Mocked-engine tests pass; still needs actual phone gameplay testing.

## Patch 32 — shared pre-snap play control (implemented)
- Directed quick, medium, deep and run play selection in the existing CALL rail.
- HOT ROUTE selects the top/middle/bottom WR or receiving TE and replaces only that receiver's private path (go, slant, out, dig, post, hitch).
- One directed call and one hot route per snap; each spends a native audible. The existing random Change Play remains available. Changes are before the snap, offline only; no save writes.
- QB career permission allows the on-field player in college and NFL; other positions and reserves stay coach-controlled.
- Mocked-native tests cover both levels, both directions, button callbacks, touch isolation, budget, phase, side, rollback and QB permissions; live mobile testing is outstanding.

## Next batches — not yet implemented or verified
- Shared gameplay: extend fatigue to every snap; visible form/stamina indicators; expand hot-route options after phone testing; ability labels on player cards; ability/weather/pressure tuning after live tests; all-weather wind and simulated gameplay coverage. Verify the human and CPU paths in college and NFL.
- College and NFL career: position battles, depth charts, practice choices and persistent morale; college portal/NIL/eligibility and NFL contract negotiation, trade requests, combine/draft projection. Extend existing systems rather than create parallel save owners.
- League ecosystem: coaching personalities and carousel, records and Hall of Fame, dynamic rivalries, weekly college/NFL league news (injuries, transactions, upsets and breakout players).
- Each batch: automated regressions plus real played games and pre-existing save import/load tests on both levels; deploy on nfl-career-fixes with the corresponding build number.

## Future optional legends system
- College and NFL historical legend pools/classes, opt-in for careers and historical exhibition matchups; use original roster data and abilities, not copied third-party ratings or art.
- Dynamic legends from your own career universe, Hall of Fame induction, retired jersey numbers, all-time teams and career milestones across levels. Historical legends remain disabled by default in realistic careers.
