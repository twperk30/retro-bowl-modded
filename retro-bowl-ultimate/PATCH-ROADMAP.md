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

## Next batches — not yet implemented or verified
- Shared gameplay: extend fatigue to every snap; visible form/stamina indicators; audibles and hot routes; ability labels on player cards; ability/weather/pressure tuning after live tests; all-weather wind and simulated gameplay coverage. Verify the human and CPU paths in college and NFL.
- College and NFL career: position battles, depth charts, practice choices and persistent morale; college portal/NIL/eligibility and NFL contract negotiation, trade requests, combine/draft projection. Extend existing systems rather than create parallel save owners.
- League ecosystem: coaching personalities and carousel, records and Hall of Fame, dynamic rivalries, weekly college/NFL league news (injuries, transactions, upsets and breakout players).
- Each batch: automated regressions plus real played games and pre-existing save import/load tests on both levels; deploy on nfl-career-fixes with the corresponding build number.
