/**
 * HY3 team alternate-name record (C8), written by Meet Manager.
 */
import { FieldRequirement, FieldType, type FieldDefinition } from '../fields';
import { CHECKSUM_FIELD, HytekRecord } from './base';

export class TeamAlternateNameRecord extends HytekRecord {
  readonly identifier = 'C8';

  protected readonly fields: FieldDefinition[] = [
    {
      name: 'alternateName',
      start: 111,
      length: 16,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    CHECKSUM_FIELD,
  ];

  alternateName?: string;
  checksum?: string;

  constructor(data?: Partial<TeamAlternateNameRecord>) {
    super();
    if (data) {
      Object.assign(this, data);
    }
  }
}
