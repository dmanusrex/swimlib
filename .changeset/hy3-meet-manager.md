---
'swimlib': minor
---

HY3, mostly for files written by Meet Manager:

- A time that cannot be read, such as `99999.00`, is now an `invalid-time`
  warning. It stopped the whole file from parsing before.
- `G1` lines hold eleven splits; the last one was lost.
- New `swimDate`, `dqReasonCode2`, `dqOfficial` and `exhibitionFlag` on results,
  entry flags on `E1`/`F1`, and `idFormat`, `meetStyle` and `sanctionNumber` on
  `B2`. `meetFee` no longer includes the meet style.
- `fullEventNumber` on `E1`/`F1` gives the event number over all four columns.
- New record types `C4`, `C7`, `C8` and `H2`.
- Mixed events and the `D` (did not finish) status pass validation.
