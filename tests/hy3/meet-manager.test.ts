import { describe, expect, it } from 'vitest';
import {
  buildHy3,
  computeHy3Checksum,
  CourseStatusCode,
  EventCategoryCode,
  IndividualEventRecord,
  IndividualResultRecord,
  MeetTypeRecord,
  parseHy3,
  RelayResultRecord,
  RelayTeamRecord,
  ResultStatusCode,
  SplitRecord,
} from '../../src/hy3/index';

/** A line with text at the given 1-based columns and a valid checksum. */
function line(...parts: [number, string][]): string {
  const chars = Array<string>(128).fill(' ');
  for (const [column, text] of parts) [...text].forEach((c, i) => (chars[column - 1 + i] = c));
  const content = chars.join('');
  return content + computeHy3Checksum(content);
}

const ENTRY: [number, string][] = [
  [1, 'E1F    1Lake FG'],
  [16, '   100A'],
];
const RESULT: [number, string][] = [
  [1, 'E2F'],
  [4, '   62.10Y'],
];

describe('hy3 files from Meet Manager', () => {
  it.each(['99999.00', ' -137.97', '33554.43'])('warns about the time %s and reads on', (time) => {
    const content = [line(...RESULT, [66, time]), line(...RESULT)].join('\r\n');
    const { byType, warnings } = parseHy3(content);
    expect(byType.individualResults).toHaveLength(2);
    expect(byType.individualResults[0]!.touchpadTime1).toBeNull();
    expect(byType.individualResults[0]!.time?.getHundredths()).toBe(6210);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toMatchObject({ code: 'invalid-time', line: 1 });
    expect(warnings[0]!.message).toContain('touchpadTime1');
  });

  it('reads all eleven splits on a line', () => {
    const slots = Array.from({ length: 11 }, (_, i): [number, string] => [
      3 + 11 * i,
      `F${String(2 * (i + 1)).padStart(2)}${(30 * (i + 1)).toFixed(2).padStart(8)}`,
    ]);
    const content = line([1, 'G1'], ...slots) + '\r\n';
    const split = SplitRecord.fromRecord(content);
    expect(split.splitLength11).toBe(22);
    expect(split.splitTime11?.getHundredths()).toBe(33000);
    expect(buildHy3(parseHy3(content))).toBe(content);
  });

  it('reads the swim date of individual and relay results', () => {
    const date = new Date(Date.UTC(2026, 11, 24));
    const e2 = IndividualResultRecord.fromRecord(line(...RESULT, [88, '12242026']));
    const f2 = RelayResultRecord.fromRecord(line([1, 'F2F'], [103, '12242026']));
    expect(e2.swimDate).toEqual(date);
    expect(f2.swimDate).toEqual(date);
  });

  it('reads the second DQ code, the official and the exhibition mark', () => {
    const e2 = IndividualResultRecord.fromRecord(
      line(...RESULT, [13, 'Q3AX'], [64, '4B'], [97, '  12']),
    );
    expect([e2.dqReasonCode, e2.dqReasonCode2, e2.dqOfficial]).toEqual(['3A', '4B', '12']);
    expect(e2.exhibitionFlag).toBe('X');
  });

  it('keeps every digit of a reaction time of ten seconds or more', () => {
    expect(IndividualResultRecord.fromRecord(line(...RESULT, [83, '10.71'])).reactionTime).toBe(
      10.71,
    );
    expect(IndividualResultRecord.fromRecord(line(...RESULT, [83, ' 0.71'])).reactionTime).toBe(
      0.71,
    );
  });

  it('accepts did not finish as a result status', () => {
    const e2 = IndividualResultRecord.fromRecord(line(...RESULT, [13, 'D']));
    expect(e2.resultStatusCode).toBe(ResultStatusCode.DID_NOT_FINISH);
    expect(e2.validate().isValid).toBe(true);
  });

  it('accepts a mixed event', () => {
    const e1 = IndividualEventRecord.fromRecord(line(...ENTRY, [14, 'XX']));
    expect([e1.gender1, e1.gender2]).toEqual([EventCategoryCode.MIXED, EventCategoryCode.MIXED]);
    expect(e1.validate().isValid).toBe(true);
  });

  it.each([
    [' 12B', '12B'],
    [' 12 ', '12'],
    ['  12', '12'],
    ['   5', '5'],
  ])('reads the event number %j in full', (columns, expected) => {
    const e1 = IndividualEventRecord.fromRecord(line(...ENTRY, [39, columns]));
    const f1 = RelayTeamRecord.fromRecord(line([1, 'F1LAKE A'], [16, '   200A'], [39, columns]));
    expect(e1.fullEventNumber).toBe(expected);
    expect(f1.fullEventNumber).toBe(expected);
    expect(e1.validate().isValid).toBe(true);
  });

  it('reads the entry flags', () => {
    const e1 = IndividualEventRecord.fromRecord(line(...ENTRY, [80, 'YN'], [84, 'X'], [96, 'TY']));
    expect([e1.scratched, e1.alternate, e1.exhibitionFlag, e1.eventType, e1.bonus]).toEqual([
      'Y',
      'N',
      'X',
      'T',
      'Y',
    ]);
  });

  it('separates the meet style from the fee', () => {
    const b2 = MeetTypeRecord.fromRecord(
      line([1, 'B2'], [93, '010103Y2 10.00'], [109, 'RV-27-01']),
    );
    expect(b2).toMatchObject({
      idFormat: '01',
      masters: '01',
      meetType: '03',
      courseCode1: CourseStatusCode.SHORT_YARDS,
      meetStyle: '2',
      meetFee: '10.00',
      sanctionNumber: 'RV-27-01',
    });
  });

  it('round-trips the C4, C7, C8 and H2 records', () => {
    const content = [
      line([1, 'C4'], [3, 'Ada Coach'], [33, 'Ben Coach'], [93, 'Dee Coach']),
      line([1, 'C7'], [3, 'First aid'], [63, '123127'], [87, 'Coach'], [107, 'Ada']),
      line([1, 'C8'], [111, 'Lake Swim']),
      line([1, 'H2'], [3, '4BIncomplete stroke cycle']),
      '',
    ].join('\r\n');
    const file = parseHy3(content);
    expect(file.warnings).toEqual([]);
    expect(file.byType.teamCoaches[0]).toMatchObject({ coach3: 'Ada Coach', coach6: 'Dee Coach' });
    expect(file.byType.coachCertifications[0]).toMatchObject({
      certification1: 'First aid',
      certificationExpiry1: '123127',
      coachLastName: 'Coach',
      coachFirstName: 'Ada',
    });
    expect(file.byType.teamAlternateNames[0]!.alternateName).toBe('Lake Swim');
    expect(file.byType.secondDqDescriptions[0]).toMatchObject({
      dqReasonCode: '4B',
      description: 'Incomplete stroke cycle',
    });
    expect(buildHy3(file)).toBe(content);
  });
});
