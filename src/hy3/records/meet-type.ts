/**
 * HY3 meet-type record (B2).
 *
 * Columns 92-93 hold the ID format, 94-95 the meet type, 96-97 the meet class,
 * 98 the first course code, 99 the meet style, 100-105 the entry fee, 106 the
 * second course code, and 108-127 the sanction number. Meet Manager writes the
 * class as a number and Team Manager as letters (AG, HS, SR).
 */
import { FieldRequirement, FieldType, type FieldDefinition } from '../fields';
import { CourseStatusCode } from '../codes';
import { CHECKSUM_FIELD, HytekRecord } from './base';

export class MeetTypeRecord extends HytekRecord {
  readonly identifier = 'B2';

  protected readonly fields: FieldDefinition[] = [
    {
      name: 'masters',
      start: 95,
      length: 2,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'meetType',
      start: 97,
      length: 2,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'courseCode1',
      start: 99,
      length: 1,
      type: FieldType.CODE,
      requirement: FieldRequirement.OPTIONAL,
      codeType: CourseStatusCode,
    },
    {
      name: 'meetFee',
      start: 101,
      length: 6,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
      justify: 'right',
    },
    {
      name: 'courseCode2',
      start: 107,
      length: 1,
      type: FieldType.CODE,
      requirement: FieldRequirement.OPTIONAL,
      codeType: CourseStatusCode,
    },
    {
      name: 'idFormat',
      start: 93,
      length: 2,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      // '1' standard, '2' two-team dual, '3' double dual.
      name: 'meetStyle',
      start: 100,
      length: 1,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'sanctionNumber',
      start: 109,
      length: 20,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    CHECKSUM_FIELD,
  ];

  /**
   * How Meet Manager divides the meet, despite the name: '01' standard, '02' to
   * '04' divisions by event, team or entry, '05' flighted, '06' by time standard.
   * A masters meet has the class '06' in `meetType` instead.
   */
  masters?: string;
  /** Meet class; see MeetClassCode for the numbers Meet Manager writes. */
  meetType?: string;
  courseCode1?: CourseStatusCode;
  /** Right-justified decimal string, e.g. '0.00' (observed in TM8 output). */
  meetFee?: string;
  courseCode2?: CourseStatusCode;
  idFormat?: string;
  meetStyle?: string;
  sanctionNumber?: string;
  checksum?: string;

  constructor(data?: Partial<MeetTypeRecord>) {
    super();
    if (data) {
      Object.assign(this, data);
    }
  }
}
