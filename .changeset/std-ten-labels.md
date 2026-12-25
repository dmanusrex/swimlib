---
'swimlib': minor
---

Read 260-byte `.STD` files with their ten labels instead of eight. Times were
assigned to the wrong label and course before. `labels`, `yearIds` and each
`times` array now have ten entries for `'std'`, and `buildStd` requires ten.

Also for STD/ST2: files whose count leaves out the header no longer lose their
last event, the text after each year is available as `descriptions`, a blank
type flag is accepted (`typeFlag` can be `''`), and the header round-trips byte
for byte.
