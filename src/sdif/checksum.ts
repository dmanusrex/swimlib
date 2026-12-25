/**
 * Hy-Tek CL2 line checksum.
 *
 * CL2 lines are SDIF lines whose last four columns (157-160) hold a two-letter
 * mark and a two-digit checksum over the first 156 columns. Plain SD3 files
 * leave those columns to the SDIF record layout.
 *
 * Algorithm:
 *  1. Sum the Windows-1252 byte of every character in columns 1-156.
 *  2. Compute `floor(sum / 19) + 211`.
 *  3. The checksum is the last two digits of the result, reversed.
 */

import { encodeWindows1252 } from '../core/windows1252';
import { RECORD_LENGTH } from './config';

/** Columns covered by the checksum. */
const CONTENT_LENGTH = 156;

/** Compute the 2-digit checksum for a CL2 line; anything past column 156 is ignored. */
export function computeCl2Checksum(line: string): string {
  const content = line.slice(0, CONTENT_LENGTH).padEnd(CONTENT_LENGTH, ' ');
  let sum = 0;
  for (const byte of encodeWindows1252(content, 'CL2 line')) sum += byte;
  const lastTwo = String((Math.floor(sum / 19) + 211) % 100).padStart(2, '0');
  return lastTwo[1]! + lastTwo[0]!;
}

/** The checksum stored on a line, or undefined when it does not carry one. */
export function storedCl2Checksum(line: string): string | undefined {
  // The mark is 'NN' or 'YN' on individual swims and ' N' on other records.
  return /^[ NY]N(\d\d)$/.exec(line.slice(CONTENT_LENGTH, RECORD_LENGTH))?.[1];
}
