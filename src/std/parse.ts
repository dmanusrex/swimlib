import { parseMmddyy } from '../core/dates';
import { SwimLibParseError, type SwimLibWarning } from '../core/errors';
import { decodeHytekTime } from '../core/hytek-timecodec';
import { decodeWindows1252 } from '../core/windows1252';
import {
  blockSizeForFormat,
  getHeaderPrefixField,
  getStandardPrefixField,
  HEADER_LAYOUT,
  labelCountForFormat,
  MAGIC,
  STANDARD_LAYOUT,
  TIME_KIND_ORDER,
  timeEntryOffset,
  TYPE_INDIVIDUAL,
  TYPE_RELAY,
  type StdFormat,
} from './layout';
import type { StdHeader, StdStandard, StdTimeMatrix } from './types';

export class StdParseError extends SwimLibParseError {}

function sliceField(frame: Uint8Array, offset: number, length: number): Uint8Array {
  return frame.subarray(offset, offset + length);
}

function parseAsciiField(frame: Uint8Array, offset: number, length: number): string {
  return decodeWindows1252(sliceField(frame, offset, length));
}

function parseRightJustifiedAge(text: string): string {
  return text.trimEnd() || text;
}

function emptyTimeMatrix(labelCount: number): StdTimeMatrix {
  const empty = Array.from({ length: labelCount }, () => 0);
  return {
    scmDqt: [...empty],
    lcmDqt: [...empty],
    scyDqt: [...empty],
    scmQt: [...empty],
    lcmQt: [...empty],
    scyQt: [...empty],
  };
}

/**
 * Unset time words are spaces or have a zero exponent byte. Older files can
 * leave stale significand bytes in front of that zero exponent.
 */
function isEmptyTimeBytes(bytes: Uint8Array): boolean {
  return bytes[3] === 0x00 || bytes.every((b) => b === 0x20);
}

function parseTimeMatrix(timesRegion: Uint8Array, labelCount: number): StdTimeMatrix {
  const matrix = emptyTimeMatrix(labelCount);
  for (let kindIndex = 0; kindIndex < TIME_KIND_ORDER.length; kindIndex++) {
    const kind = TIME_KIND_ORDER[kindIndex]!;
    for (let labelIndex = 0; labelIndex < labelCount; labelIndex++) {
      const off = timeEntryOffset(kindIndex, labelIndex, labelCount);
      const bytes = timesRegion.subarray(off, off + 4);
      matrix[kind][labelIndex] = isEmptyTimeBytes(bytes) ? 0 : decodeHytekTime(bytes);
    }
  }
  return matrix;
}

/** Decode a header block. Also used by the builder to spot unchanged fields. */
export function parseHeaderFrame(frame: Uint8Array, format: StdFormat): StdHeader {
  const layout = HEADER_LAYOUT[format];
  if (frame.length !== layout.blockSize) {
    throw new StdParseError(`header frame must be ${layout.blockSize} bytes`);
  }
  for (let i = 0; i < MAGIC.length; i++) {
    if (frame[i] !== MAGIC[i]) {
      throw new StdParseError(`missing 'STD' magic; got ${decodeWindows1252(frame.slice(0, 3))}`);
    }
  }

  const countField = getHeaderPrefixField('standardBlockCount');
  const dateField = getHeaderPrefixField('createdDate');
  const countRaw = parseAsciiField(frame, countField.offset, countField.length).trim();
  if (!/^\d+$/.test(countRaw)) {
    throw new StdParseError(`non-numeric standard block count ${JSON.stringify(countRaw)}`);
  }
  const standardBlockCount = Number(countRaw);
  if (standardBlockCount < 1) {
    throw new StdParseError(`standardBlockCount must be >= 1, got ${standardBlockCount}`);
  }

  const createdDate = parseMmddyy(parseAsciiField(frame, dateField.offset, dateField.length));

  const labels: string[] = [];
  const labelWidth = layout.labels.length / layout.labelCount;
  for (let i = 0; i < layout.labelCount; i++) {
    const off = layout.labels.offset + i * labelWidth;
    labels.push(parseAsciiField(frame, off, labelWidth).trim());
  }

  const yearIds: string[] = [];
  const descriptions: string[] = [];
  for (let i = 0; i < layout.yearSlotCount; i++) {
    const base = layout.firstYearOffset + i * layout.yearSlotStride;
    yearIds.push(parseAsciiField(frame, base, layout.yearId.length).trim());
    descriptions.push(
      parseAsciiField(frame, base + layout.yearId.length, layout.yearPad.length).trim(),
    );
  }

  const header: StdHeader = {
    standardBlockCount,
    createdDate,
    labels,
    yearIds,
    descriptions,
    headerRaw: new Uint8Array(frame),
  };

  const trailing = layout.trailingPad;
  if (trailing.length > 0) {
    header.headerTrailingPad = new Uint8Array(sliceField(frame, trailing.offset, trailing.length));
  }

  return header;
}

function parseStandardFrame(frame: Uint8Array, format: StdFormat): StdStandard {
  const layout = STANDARD_LAYOUT[format];
  const labelCount = labelCountForFormat(format);

  if (frame.length !== layout.blockSize) {
    throw new StdParseError(`standard frame must be ${layout.blockSize} bytes`);
  }

  const distanceField = getStandardPrefixField('distance');
  const lowerAgeField = getStandardPrefixField('lowerAge');
  const upperAgeField = getStandardPrefixField('upperAge');
  const typeFlagField = getStandardPrefixField('typeFlag');

  const gender = parseAsciiField(frame, 0, 1);
  const stroke = parseAsciiField(frame, 1, 1);
  const distance = parseAsciiField(frame, distanceField.offset, distanceField.length).trim();
  const lowerAge = parseRightJustifiedAge(
    parseAsciiField(frame, lowerAgeField.offset, lowerAgeField.length),
  );
  const upperAge = parseRightJustifiedAge(
    parseAsciiField(frame, upperAgeField.offset, upperAgeField.length),
  );
  const typeFlag = parseAsciiField(frame, typeFlagField.offset, 1).trim();
  const padField = getStandardPrefixField('padBeforeTimes');

  if (typeFlag !== TYPE_INDIVIDUAL && typeFlag !== TYPE_RELAY && typeFlag !== '') {
    throw new StdParseError(`unknown type flag ${JSON.stringify(typeFlag)}`);
  }

  const timesRegion = sliceField(frame, layout.times.offset, layout.times.length);
  const times = parseTimeMatrix(timesRegion, labelCount);

  const standard: StdStandard = {
    gender,
    stroke,
    distance,
    lowerAge,
    upperAge,
    typeFlag,
    times,
    timesRegionRaw: new Uint8Array(timesRegion),
    padBeforeTimes: new Uint8Array(sliceField(frame, padField.offset, padField.length)),
  };

  if (layout.trailingPad) {
    standard.blockTrailingPad = new Uint8Array(
      sliceField(frame, layout.trailingPad.offset, layout.trailingPad.length),
    );
  }

  return standard;
}

/** True when a complete, plausible standard block starts at `offset`. */
function hasStandardBlockAt(bytes: Uint8Array, offset: number, blockSize: number): boolean {
  if (offset + blockSize > bytes.length) return false;
  // Gender, stroke, 4-character distance, ages and type flag.
  return /^[0-9][0-9][0-9]+ *$/.test(parseAsciiField(bytes, offset, 6));
}

export interface ParseStdResult {
  header: StdHeader;
  standards: StdStandard[];
  warnings: SwimLibWarning[];
}

/** Parse a Hy-Tek time standards file. Caller must supply `format` (no auto-detection). */
export function parseStd(input: ArrayBuffer | Uint8Array, format: StdFormat): ParseStdResult {
  const bytes = input instanceof Uint8Array ? input : new Uint8Array(input);
  const blockSize = blockSizeForFormat(format);

  if (bytes.length < blockSize) {
    throw new StdParseError(`file too short for header: need at least ${blockSize} bytes`);
  }

  const warnings: SwimLibWarning[] = [];
  const header = parseHeaderFrame(bytes.subarray(0, blockSize), format);
  // Many files from Hy-Tek count the standard blocks only, leaving one more
  // block after the declared total.
  const declaredLength = header.standardBlockCount * blockSize;
  if (hasStandardBlockAt(bytes, declaredLength, blockSize)) {
    header.countExcludesHeader = true;
  }
  const blockCount = header.standardBlockCount + (header.countExcludesHeader ? 1 : 0);
  const logicalLength = blockCount * blockSize;

  if (bytes.length < logicalLength) {
    throw new StdParseError(
      `truncated file: header declares ${blockCount} blocks (${logicalLength} bytes) but input has ${bytes.length} bytes`,
    );
  }
  if (bytes.length > logicalLength) {
    warnings.push({
      code: 'trailing-data-ignored',
      message: `${bytes.length - logicalLength} bytes beyond the declared ${blockCount} blocks were ignored`,
    });
  }

  const fileBytes = bytes.subarray(0, logicalLength);
  const standards: StdStandard[] = [];
  for (let i = 1; i < blockCount; i++) {
    const off = i * blockSize;
    standards.push(parseStandardFrame(fileBytes.subarray(off, off + blockSize), format));
  }

  return { header, standards, warnings };
}

/** @deprecated Use {@link parseStd}. */
export const parseStdFile = parseStd;
/** @deprecated Use {@link ParseStdResult}. */
export type ParseStdFileResult = ParseStdResult;
