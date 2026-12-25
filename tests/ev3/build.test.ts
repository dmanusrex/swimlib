import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  buildEv3,
  buildHeaderLine,
  calculateEv3Checksum,
  Ev3BuildError,
  parseEv3,
} from '../../src/ev3/index';

const SAMPLE = new URL('../fixtures/sample-meet.ev3', import.meta.url);

describe('EV3 writer', () => {
  const sample = fs.readFileSync(SAMPLE, 'latin1');

  it('parse → build round-trips the sample except its synthetic check digit', () => {
    const parsed = parseEv3(sample);
    // The committed sample carries a synthetic '12345' check digit, so it
    // parses with a checksum warning...
    expect(parsed.warnings.map((w) => w.code)).toEqual(['checksum-mismatch']);

    // ...and building with preserveCheckDigit reproduces it byte-for-byte.
    const preserved = buildEv3(parsed, { preserveCheckDigit: true });
    expect(preserved).toBe(sample);
  });

  it('build computes a valid check digit that verifies on re-parse', () => {
    const parsed = parseEv3(sample);
    const built = buildEv3(parsed);
    const reparsed = parseEv3(built);
    expect(reparsed.warnings).toEqual([]);
    expect(reparsed.events).toHaveLength(parsed.events.length);
  });

  it('checksum-valid output round-trips byte-identically', () => {
    const valid = buildEv3(parseEv3(sample));
    expect(buildEv3(parseEv3(valid))).toBe(valid);
  });

  it('writes CRLF line endings with a trailing terminator', () => {
    const built = buildEv3(parseEv3(sample));
    expect(built.endsWith('\r\n')).toBe(true);
    expect(built.split('\r\n').length - 1).toBe(parseEv3(sample).events.length + 1);
  });

  it('writes no-time qualifying fields as empty, not 0.00', () => {
    const parsed = parseEv3(sample);
    const withEmpty = parsed.events.find((e) => e.lcm_dqt === '0.00');
    expect(withEmpty).toBeDefined();
    const built = buildEv3(parsed);
    expect(built).not.toContain(';0.00;0.00;');
  });

  it('checksum matches the documented algorithm', () => {
    const parsed = parseEv3(sample);
    const headerLine = buildHeaderLine(parsed.header);
    const withoutDigit = headerLine.substring(0, headerLine.lastIndexOf(';'));
    const digit = headerLine.substring(headerLine.lastIndexOf(';') + 1);
    expect(calculateEv3Checksum(withoutDigit)).toBe(digit);
    // 4 digits + third character of the line
    expect(digit).toHaveLength(5);
    expect(digit.charAt(4)).toBe(withoutDigit.charAt(2));
  });

  describe('with files laid out as Meet Manager writes them', () => {
    const fields = (
      "Riverside Winter Open;Riverside Aquatic Center;01/16/2027;01/17/2027;01/16/2027;YO;0;5;0;Created by Hy-Tek's MEET MANAGER;" +
      'Riverside Swim Club;8.0Gh;12/24/2026;3;RV-27-01;520;09/01/2026;8;0;6;2;1;A;01/08/2027;1 Pool Lane;;Riverside;NE;00000;USA;NE;N;N;12/01/2026'
    ).split(';');
    const events = [
      '1;1A;F;1;I;G;11;12;100;A;0;;;N;6.5;;1:24.50;;1:22.00;;1:15.00;1;1;1;09:00AM;Y;4;3;1;0*>',
      '1;1B;F;1;I;B;11;12;100;A;0;;;N;6.5;;1:24.50;;1:22.00;;1:15.00;1;1;1;09:00AM;Y;4;3;1;0*>',
      '2;2;P;2;I;W;13;109;200;E;0;;;T;6.5;;2:48.00;;2:44.00;;2:30.00;1;2;1;09:00AM;Y;4;3;1;0*>',
      '3;3;F;1;R;X;0;109;200;E;0;;;N;12;;;;;;;2;1;2;09:00AM;Y;4;3;1;4*>',
    ];
    const file = (headerFields: number): string => {
      const line = fields.slice(0, headerFields - 1).join(';');
      return [`${line};${calculateEv3Checksum(line)}*>`, ...events, ''].join('\r\n');
    };

    it.each([24, 32, 33, 35])('round-trips a %i-field header byte for byte', (count) => {
      const parsed = parseEv3(file(count));
      expect(parsed.warnings).toEqual([]);
      expect(buildEv3(parsed)).toBe(file(count));
    });

    it('leaves fields an older header does not have empty', () => {
      const { header } = parseEv3(file(24));
      expect(header.class).toBe('A');
      expect(header.entry_deadline).toBe('');
      expect(header.check_digit).toMatch(/^\d{4}v\*>$/);
    });

    it('keeps the stored sex code beside the normalized one', () => {
      const parsed = parseEv3(file(35));
      expect(parsed.events.map((e) => e.gender)).toEqual(['F', 'M', 'F', 'X']);
      expect(parsed.events.map((e) => e.gender_code)).toEqual(['G', 'B', 'W', 'X']);
    });

    it('writes a changed gender', () => {
      const parsed = parseEv3(file(35));
      parsed.events[0]!.gender = 'M';
      expect(buildEv3(parsed).split('\r\n')[1]).toMatch(/^1;1A;F;1;I;M;/);
    });

    it('does not leave the line marker in the last event field', () => {
      const parsed = parseEv3(file(35));
      expect(parsed.events.map((e) => e.relay_team_members)).toEqual(['0', '0', '0', '4']);
    });
  });

  it('rejects headers too short to checksum', () => {
    const parsed = parseEv3(sample);
    const tiny = {
      ...parsed.header,
      meet_name: 'X',
      pool_name: '',
      pool_address1: '',
      pool_address2: '',
      pool_city: '',
      meet_software: '',
      meet_sw_version: '',
      file_format: '',
      entry_deadline: '',
      entry_open_date: '',
      date_generated: '',
      meet_start_date: '',
      meet_end_date: '',
      age_up_date: '',
      valid_times_start_date: '',
      sanction_number: '',
      pool_postal_code: '',
      pool_country: '',
      pool_province: '',
      host_LSC: '',
    };
    expect(() => buildEv3({ header: tiny, events: [] })).toThrow(Ev3BuildError);
    expect(() => buildEv3({ header: tiny, events: [] })).toThrow(/128/);
  });

  it('rejects field values containing the delimiter', () => {
    const parsed = parseEv3(sample);
    parsed.header.meet_name = 'Bad;Name';
    expect(() => buildEv3(parsed)).toThrow(/delimiter/);
  });
});
