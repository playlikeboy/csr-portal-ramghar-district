/** Which organisation types belong to each registry, in the order the lists show them. */
export const ORG_TYPES_BY_KIND = {
  CORPORATE: ['CORPORATE', 'PSU', 'FOUNDATION', 'OTHER'],
  IMPLEMENTING_AGENCY: ['NGO', 'TRUST', 'SECTION_8_COMPANY', 'OTHER'],
} as const;

export const ORG_TYPE_LABEL: Record<string, string> = {
  CORPORATE: 'Company',
  PSU: 'Public sector undertaking',
  FOUNDATION: 'Corporate foundation',
  NGO: 'NGO / society',
  TRUST: 'Trust',
  SECTION_8_COMPANY: 'Section 8 company',
  OTHER: 'Other',
};

export type OrgType = (typeof ORG_TYPES_BY_KIND)[keyof typeof ORG_TYPES_BY_KIND][number];

export const ORG_TEXT_FIELDS = ['legalName', 'displayName', 'cin', 'crn', 'registrationReference', 'pan', 'registeredAddress', 'website', 'csrContactName', 'csrContactEmail', 'csrContactPhone', 'annualCsrProgramme', 'experienceSummary', 'pastProjects'] as const;
export type OrgTextField = (typeof ORG_TEXT_FIELDS)[number];

/** The parts of an organisation record that the district's form edits. A database row fits. */
export type EditableOrganization = Record<Exclude<OrgTextField, 'legalName'>, string | null> & {
  id: string;
  legalName: string;
  organizationType: OrgType;
  sectorsOfInterest: string[];
  blockPreferences: string[];
  yearEstablished: number | null;
  updatedAt: Date;
};

/** Leaves out everything the form does not edit, so that only this much goes to the browser. */
export function toEditableOrganization(o: EditableOrganization): EditableOrganization {
  const texts = Object.fromEntries(ORG_TEXT_FIELDS.map((k) => [k, o[k]])) as Pick<EditableOrganization, OrgTextField>;
  return {...texts, id: o.id, organizationType: o.organizationType, sectorsOfInterest: o.sectorsOfInterest, blockPreferences: o.blockPreferences, yearEstablished: o.yearEstablished, updatedAt: o.updatedAt};
}
