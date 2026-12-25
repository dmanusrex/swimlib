---
'swimlib': minor
---

EV3: read headers written by older Meet Manager versions (24, 32 or 33 fields),
whose check digit was taken from the wrong field and always reported as a
mismatch. `field_count` records the length so the file is written back the same.

`buildEv3` now writes the stored sex code (`B`, `G`, `W`), kept in `gender_code`,
instead of the normalized `M`/`F`, and keeps the `*>` that ends each line. That
marker no longer appears in `relay_team_members`. Added `X` to `Ev3Gender`, and
time trial, swim-off and open water to `Ev3EventType`. `Ev3SeedingType` is
deprecated: the `seeding_type` field holds the course setting.
