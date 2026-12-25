/**
 * HY3 additional-coaches record (C4).
 *
 * Team Manager writes the third to sixth coach of a team here, each as a full
 * name in a 30-character slot.
 */
import { FieldRequirement, FieldType, type FieldDefinition } from '../fields';
import { CHECKSUM_FIELD, HytekRecord } from './base';

export class TeamCoachesRecord extends HytekRecord {
  readonly identifier = 'C4';

  protected readonly fields: FieldDefinition[] = [
    {
      name: 'coach3',
      start: 3,
      length: 30,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'coach4',
      start: 33,
      length: 30,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'coach5',
      start: 63,
      length: 30,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'coach6',
      start: 93,
      length: 30,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    CHECKSUM_FIELD,
  ];

  coach3?: string;
  coach4?: string;
  coach5?: string;
  coach6?: string;
  checksum?: string;

  constructor(data?: Partial<TeamCoachesRecord>) {
    super();
    if (data) {
      Object.assign(this, data);
    }
  }
}
