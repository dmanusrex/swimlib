/**
 * E2 follows an E1 entry and stores one individual result. The leading fields
 * are round [2], time [3:10], course [11], status [12], DQ reason [13:14],
 * heat [20:22], lane [23:25], heat placing [26:28], and overall placing
 * [29:32]. Timing-system values occupy [36:59] and [65:81], points are at
 * [60:62], reaction time at [82:86], and the date at [87:94] in Meet Manager files or
 * [102:109] in Team Manager files.
 *
 * Published community descriptions differ by one character for several
 * right-aligned numeric values. The contiguous ranges used here were verified
 * against Team Manager result exports. In those exports points are stored in
 * tenths, and the three-character status area separates a one-character result
 * state from a two-character DQ reason.
 */
import { SwimTime } from '../../core/swimtime';
import { FieldRequirement, FieldType, type FieldDefinition } from '../fields';
import { CourseStatusCode, ResultStatusCode, RoundCode } from '../codes';
import { CHECKSUM_FIELD, HytekRecord } from './base';

export class IndividualResultRecord extends HytekRecord {
  readonly identifier = 'E2';

  protected readonly fields: FieldDefinition[] = [
    {
      name: 'round',
      start: 3,
      length: 1,
      type: FieldType.CODE,
      requirement: FieldRequirement.MANDATORY,
      codeType: RoundCode,
    },
    {
      name: 'time',
      start: 4,
      length: 8,
      type: FieldType.TIME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'course',
      start: 12,
      length: 1,
      type: FieldType.CODE,
      requirement: FieldRequirement.OPTIONAL,
      codeType: CourseStatusCode,
    },
    {
      name: 'resultStatusCode',
      start: 13,
      length: 1,
      type: FieldType.CODE,
      requirement: FieldRequirement.OPTIONAL,
      codeType: ResultStatusCode,
    },
    {
      name: 'dqReasonCode',
      start: 14,
      length: 2,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'heat',
      start: 21,
      length: 3,
      type: FieldType.INTEGER,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'lane',
      start: 24,
      length: 3,
      type: FieldType.INTEGER,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'heatPlace',
      start: 27,
      length: 3,
      type: FieldType.INTEGER,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'overallPlace',
      start: 30,
      length: 4,
      type: FieldType.INTEGER,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      // Observed exports place points in 0-based [60:62], right-justified and
      // stored in tenths (for example, '40' represents 4.0 points).
      name: 'points',
      start: 61,
      length: 3,
      type: FieldType.INTEGER,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'backupTime1',
      start: 37,
      length: 8,
      type: FieldType.TIME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'backupTime2',
      start: 45,
      length: 8,
      type: FieldType.TIME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'backupTime3',
      start: 53,
      length: 8,
      type: FieldType.TIME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'touchpadTime1',
      start: 66,
      length: 8,
      type: FieldType.TIME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'touchpadTime2',
      start: 75,
      length: 8,
      type: FieldType.TIME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'reactionTime',
      start: 83,
      length: 5,
      type: FieldType.DECIMAL,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'dayOfEvent',
      start: 103,
      length: 8,
      type: FieldType.DATE,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      // Second DQ code, from the Secondary DQ Code dialog in Meet Manager.
      name: 'dqReasonCode2',
      start: 64,
      length: 2,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      // Swim date in Meet Manager result files.
      name: 'swimDate',
      start: 88,
      length: 8,
      type: FieldType.DATE,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      // ID of the official who made the DQ call; '0' or blank for none.
      name: 'dqOfficial',
      start: 97,
      length: 4,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
      justify: 'right',
    },
    {
      // 'X' on an exhibition swim, as in F2.
      name: 'exhibitionFlag',
      start: 16,
      length: 1,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    CHECKSUM_FIELD,
  ];

  round!: RoundCode;
  time?: SwimTime;
  course?: CourseStatusCode;
  resultStatusCode?: ResultStatusCode;
  dqReasonCode?: string;
  heat?: number;
  lane?: number;
  heatPlace?: number;
  overallPlace?: number;
  points?: number;
  backupTime1?: SwimTime;
  backupTime2?: SwimTime;
  backupTime3?: SwimTime;
  touchpadTime1?: SwimTime;
  touchpadTime2?: SwimTime;
  reactionTime?: number;
  dayOfEvent?: Date;
  dqReasonCode2?: string;
  swimDate?: Date;
  dqOfficial?: string;
  exhibitionFlag?: string;
  checksum?: string;

  constructor(data?: Partial<IndividualResultRecord>) {
    super();
    if (data) {
      Object.assign(this, data);
    }
  }
}
