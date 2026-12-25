# Hy-Tek time standard files (`.STD` / `.ST2`) — `swimlib/std`

Binary layout for Hy-Tek Meet Manager time standard exports. Time words use
the same modified float encoding as `.REC` files — see
[`rec.md`](./rec.md#time-encoding-4-bytes-little-endian).

## API

```ts
import { parseStd, buildStd } from 'swimlib/std';

const { header, standards, warnings } = parseStd(bytes, 'st2'); // format required
const rebuilt: Uint8Array = buildStd(header, standards, 'st2');
```

| Export                                | Role                                                          |
| ------------------------------------- | ------------------------------------------------------------- |
| `parseStd(input, format)`             | **`format` required:** `'st2'` or `'std'`. No auto-detection. |
| `buildStd(header, standards, format)` | Returns one header block plus one block per standard.         |

(`parseStdFile` / `buildStdFile` remain as deprecated aliases.)

### Parse rules

1. Caller supplies `format` (block size 320 vs 260).
2. Read header frame; validate magic `STD`.
3. Read `standardBlockCount` frames from offset 0. If another complete standard
   block follows, the count left out the header: that block is read too and
   `countExcludesHeader` is set.
4. Bytes after the last frame (vendor trailing junk) are ignored
   with a `trailing-data-ignored` warning.
5. Error if `input.length` is less than the logical size (truncated).

## Block sizes

| Format | Block size | Labels | Time entries per standard row |
| ------ | ---------- | ------ | ----------------------------- |
| ST2    | 320        | 12     | 72 (12 × 6 kinds)             |
| STD    | 260        | 10     | 60 (10 × 6 kinds)             |

`standardBlockCount` includes the header frame in Meet Manager 8 exports (same
convention as `.REC` `recordCount`). Most standards files that Hy-Tek supplies,
such as `TUSS.STD`, count the standard blocks only.

## Time kinds (per label column)

Order in file for each label index `L`:

1. SCM-DQT — SCM De-Qualifying Time (slower than / minimum time in Lenex)
2. LCM-DQT — LCM De-Qualifying Time (slower than / minimum time in Lenex)
3. SCY-DQT — SCY De-Qualifying Time (slower than / doesn't exist in Lenex)
4. SCM-QT — SCM Qualifying Time (faster than / maximum time in Lenex)
5. LCM-QT — LCM Qualifying Time (faster than / maximum time in Lenex)
6. SCY-QT — SCY Qualifying Time (faster than / doesn't exist in Lenex)

Byte offset within the times region (kind-major):
`(kindIndex * labelCount + L) * 4`.

## Header layout (ST2)

| Field         | Offset | Length  | Notes                            |
| ------------- | ------ | ------- | -------------------------------- |
| Magic         | 0      | 3       | `STD`                            |
| Block count   | 3      | 4       | Right-justified, space-padded    |
| Created date  | 7      | 6       | `MMDDYY`                         |
| Pad           | 13     | 7       | Spaces                           |
| Labels        | 20     | 48      | 12 × 4 chars, left-justified     |
| Year and text | 68     | 20 × 12 | Each: 4-char year + 16-char text |
| Trailing pad  | 308    | 12      | Spaces                           |

## Header layout (STD)

The same, with 10 labels (40 bytes) at offset 20 and 10 year-and-text slots
(20 bytes each) at offset 60. There is no trailing pad (total 260).

## Standard row layout

| Field     | Offset | Length                | Notes                                                     |
| --------- | ------ | --------------------- | --------------------------------------------------------- |
| Gender    | 0      | 1                     | ASCII `1` = men/boys, `2` = women/girls                   |
| Stroke    | 1      | 1                     | ASCII `1`=Free, `2`=Back, `3`=Breast, `4`=Fly, `5`=Medley |
| Distance  | 2      | 4                     | Left-justified                                            |
| Lower age | 6      | 2                     | Right-justified; `"  "` = under                           |
| Upper age | 8      | 2                     | Right-justified; `"  "` = over                            |
| Type      | 10     | 1                     | `I` / `R`; blank in some 1999 files                       |
| Pad       | 11     | 9                     | Spaces                                                    |
| Times     | 20     | 288 (ST2) / 240 (STD) | Modified float LE                                         |
| Pad       | 308    | 12                    | ST2 only                                                  |

Unset time slots are all spaces or have a zero exponent byte (the last of the
four); both decode to `0`. Older files can leave stale bytes before that zero. Building writes time bytes only when `seconds > 0`.

## Round-trip guarantee

Parsed standards keep `timesRegionRaw` (the full times bytes), `padBeforeTimes`
and, for ST2, `blockTrailingPad`. When present, these raw regions are written
back verbatim. The header keeps `headerRaw`: header fields that still hold the
value read are written back from it, and changed ones are formatted afresh. A
parse → build cycle is byte-identical.

## Reference material

- `tests/fixtures/test_std.st2` — ST2 reference fixture
