/**
 * HY3 second disqualification-description record (H2).
 *
 * Follows an H1 when a relay has a second DQ code. Same layout as H1.
 */
import { FieldRequirement, FieldType, type FieldDefinition } from '../fields';
import { CHECKSUM_FIELD, HytekRecord } from './base';

export class SecondDqDescriptionRecord extends HytekRecord {
  readonly identifier = 'H2';

  protected readonly fields: FieldDefinition[] = [
    {
      name: 'dqReasonCode',
      start: 3,
      length: 2,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.MANDATORY,
    },
    {
      name: 'description',
      start: 5,
      length: 124,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    CHECKSUM_FIELD,
  ];

  dqReasonCode!: string;
  description?: string;
  checksum?: string;

  constructor(data?: Partial<SecondDqDescriptionRecord>) {
    super();
    if (data) {
      Object.assign(this, data);
    }
  }
}
