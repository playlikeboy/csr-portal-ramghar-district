import type {ProjectStatus} from './db/schema';

export type MasterRegisterBucket = 'SANCTIONED_NOT_STARTED' | 'IN_PROGRESS' | 'DELAYED' | 'COMPLETED';

/** The stage of a sanctioned project. Null while the district has not approved it, or when it was turned down. */
export function bucketForStatus(status: ProjectStatus): MasterRegisterBucket | null {
  switch (status) {
    case 'APPROVED_FOR_LISTING':
    case 'PUBLISHED':
    case 'INTEREST_RECEIVED':
    case 'PARTNERSHIP_IN_PROGRESS':
    case 'PARTNERSHIP_FORMALIZED':
      return 'SANCTIONED_NOT_STARTED';
    case 'IMPLEMENTATION':
      return 'IN_PROGRESS';
    case 'DELAYED':
      return 'DELAYED';
    case 'COMPLETED':
    case 'CLOSED':
      return 'COMPLETED';
    default:
      return null;
  }
}
