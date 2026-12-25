---
'swimlib': minor
---

`parseCl2` verifies the checksum at the end of each CL2 line and reports
`checksum-mismatch` warnings. The `checksum` option takes `'warn'` (default),
`'error'` or `'ignore'`, as in `parseHy3`. `computeCl2Checksum` is exported.

A time that cannot be read in an SD3 or CL2 file, such as `0.:07999`, is now an
`invalid-time` warning. It stopped the whole file from parsing before.

Times with blank minutes, such as `:53.12`, are read as 53.12 instead of throwing.
