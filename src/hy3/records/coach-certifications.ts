/**
 * HY3 coach-certifications record (C7), written by Meet Manager.
 *
 * Four certifications of 15 characters, their expiry dates as MMDDYY, and the
 * coach's name.
 */
import { FieldRequirement, FieldType, type FieldDefinition } from '../fields';
import { CHECKSUM_FIELD, HytekRecord } from './base';

export class CoachCertificationsRecord extends HytekRecord {
  readonly identifier = 'C7';

  protected readonly fields: FieldDefinition[] = [
    {
      name: 'certification1',
      start: 3,
      length: 15,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certification2',
      start: 18,
      length: 15,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certification3',
      start: 33,
      length: 15,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certification4',
      start: 48,
      length: 15,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certificationExpiry1',
      start: 63,
      length: 6,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certificationExpiry2',
      start: 69,
      length: 6,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certificationExpiry3',
      start: 75,
      length: 6,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'certificationExpiry4',
      start: 81,
      length: 6,
      type: FieldType.ALPHA,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'coachLastName',
      start: 87,
      length: 20,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    {
      name: 'coachFirstName',
      start: 107,
      length: 20,
      type: FieldType.NAME,
      requirement: FieldRequirement.OPTIONAL,
    },
    CHECKSUM_FIELD,
  ];

  certification1?: string;
  certification2?: string;
  certification3?: string;
  certification4?: string;
  certificationExpiry1?: string;
  certificationExpiry2?: string;
  certificationExpiry3?: string;
  certificationExpiry4?: string;
  coachLastName?: string;
  coachFirstName?: string;
  checksum?: string;

  constructor(data?: Partial<CoachCertificationsRecord>) {
    super();
    if (data) {
      Object.assign(this, data);
    }
  }
}
