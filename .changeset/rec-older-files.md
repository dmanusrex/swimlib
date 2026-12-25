---
'swimlib': minor
---

REC: read older files whose records have a blank century or no date, which threw
before. `recordDate` can now be `null`, and an unset time reads as `0`.

The century that Meet Manager stores after the set name is now returned as
`generationCentury` instead of being part of `setName`. Header dates in REC and
STD/ST2 files with no century no longer land in the future: `99` reads as 1999.
