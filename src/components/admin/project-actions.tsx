'use client';

import {useRouter} from 'next/navigation';
import {deleteProjectAction, freezeProjectAction, unfreezeProjectAction} from '@/server/actions/project-admin';
import type {ProjectPowers} from '@/server/rbac';
import {RecordActions} from './record-actions';

export function ProjectActions({
  id,
  name,
  isFrozen,
  powers,
  isCompact,
  leaveTo,
}: {
  id: string;
  name: string;
  isFrozen: boolean;
  powers: ProjectPowers;
  isCompact?: boolean;
  /** Where to go after a delete, when the page shown is the project itself. */
  leaveTo?: string;
}) {
  const router = useRouter();
  return (
    <RecordActions
      noun="project"
      name={name}
      isFrozen={isFrozen}
      isCompact={isCompact}
      editHref={powers.canEdit ? `/admin/projects/${id}/edit` : undefined}
      onFreeze={powers.canFreeze ? (reason) => freezeProjectAction({id, reason}) : undefined}
      onUnfreeze={powers.canFreeze ? () => unfreezeProjectAction({id}) : undefined}
      onDelete={powers.canDelete ? (reason) => deleteProjectAction({id, reason}) : undefined}
      onDeleted={leaveTo ? () => router.replace(leaveTo) : undefined}
      freezeNote="Nobody can change its data until it is unfrozen."
      deleteNote="It leaves every list, total and public page."
    />
  );
}
