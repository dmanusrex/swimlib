import type { CalendarDate } from '../core/dates';
import type { StdTimeKind } from './layout';

/** First block of a `.ST2` / `.STD` file (logical view). */
export interface StdHeader {
  /** Block count as stored; includes this header unless `countExcludesHeader`. */
  standardBlockCount: number;
  /** Set when the stored count covers the standard blocks only. */
  countExcludesHeader?: boolean;
  createdDate: CalendarDate;
  labels: string[];
  yearIds: string[];
  /** Text after each year, up to 16 characters (e.g. `USS AAAA`). */
  descriptions?: string[];
  /** Exactly 12 bytes (ST2 only) when round-tripping. */
  headerTrailingPad?: Uint8Array;
  /**
   * The header block as read. Fields whose value is unchanged are written
   * back from it, so original padding and alignment survive a round trip.
   */
  headerRaw?: Uint8Array;
}

export type StdTimeMatrix = Record<StdTimeKind, number[]>;

export interface StdStandard {
  gender: string;
  stroke: string;
  distance: string;
  lowerAge: string;
  upperAge: string;
  /** Empty when the file leaves the flag blank, as some 1999 files do. */
  typeFlag: 'I' | 'R' | '';
  times: StdTimeMatrix;
  /** Full times region for byte-identical STD/ST2 round-trip when padding matters. */
  timesRegionRaw?: Uint8Array;
  /** The 9 bytes before the times, kept for byte-identical round-trip. */
  padBeforeTimes?: Uint8Array;
  /** 12 bytes (ST2 only) for byte-identical round-trip. */
  blockTrailingPad?: Uint8Array;
}
