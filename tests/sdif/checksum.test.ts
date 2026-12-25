import { describe, expect, it } from 'vitest';
import {
  computeCl2Checksum,
  IndividualEventRecord,
  parseCl2,
  parseSdif,
  SdifParseError,
} from '../../src/sdif/index';

/** A CL2 line with the mark and checksum in columns 157-160. */
function cl2(content: string, mark = ' N'): string {
  return content.padEnd(156) + mark + computeCl2Checksum(content);
}

const HEADER = 'A01V3      02Meet Results';
const TEAM = 'C11        COLAKE  Lakeside Swim Club';

describe('CL2 checksum', () => {
  it('follows the documented steps', () => {
    // 156 spaces: 156 * 32 = 4992, floor(4992 / 19) + 211 = 473, reversed '37'.
    expect(computeCl2Checksum('')).toBe('37');
    // One 'A' (65) in place of a space: 5025, 264 + 211 = 475.
    expect(computeCl2Checksum('A')).toBe('57');
  });

  it('sums Windows-1252 bytes, not Unicode code points', () => {
    // A right single quote is byte 0x92: 4992 - 32 + 146 = 5106, 268 + 211 = 479.
    expect(computeCl2Checksum('\u2019')).toBe('97');
  });

  it('accepts matching lines, whatever the mark', () => {
    const content = [cl2(HEADER), cl2(TEAM, 'NN'), cl2(TEAM, 'YN')].join('\r\n');
    expect(parseCl2(content).warnings).toEqual([]);
  });

  it('warns about an edited line', () => {
    const edited = cl2(TEAM).replace('Lakeside', 'Pineside');
    const { records, warnings } = parseCl2([cl2(HEADER), edited].join('\r\n'));
    expect(records).toHaveLength(2);
    expect(warnings.map((w) => [w.code, w.line])).toEqual([['checksum-mismatch', 2]]);
  });

  it('honours the checksum option', () => {
    const edited = cl2(TEAM).replace('Lakeside', 'Pineside');
    expect(() => parseCl2(edited, { checksum: 'error' })).toThrow(SdifParseError);
    expect(parseCl2(edited, { checksum: 'ignore' }).warnings).toEqual([]);
  });

  it('leaves lines without a checksum, and SD3 files, alone', () => {
    const codes = (warnings: { code: string }[]): string[] => warnings.map((w) => w.code);
    expect(codes(parseCl2(HEADER).warnings)).not.toContain('checksum-mismatch');
    const edited = cl2(TEAM).replace('Lakeside', 'Pineside');
    expect(codes(parseSdif(edited).warnings)).not.toContain('checksum-mismatch');
  });
});

describe('unreadable times', () => {
  const swim = new IndividualEventRecord({ name: 'Lake, Test' });
  const { start } = swim.getFieldDefinitions().find((f) => f.name === 'finalsTime')!;
  const line = swim.toRecord();
  const damaged = line.slice(0, start - 1) + '0.:07999' + line.slice(start + 7);

  it('become a warning, and the rest of the file is read', () => {
    const { byType, warnings } = parseCl2([damaged, line].join('\r\n'), { checksum: 'ignore' });
    expect(byType.individualEvents).toHaveLength(2);
    expect(byType.individualEvents[0]!.finalsTime).toBeNull();
    expect(byType.individualEvents[0]!.name).toBe('Lake, Test');
    expect(warnings).toMatchObject([{ code: 'invalid-time', line: 1 }]);
  });

  it('throw in strict mode', () => {
    expect(() => parseCl2(damaged, { strict: true })).toThrow(SdifParseError);
  });
});
