'use client';

import {useRouter} from 'next/navigation';
import {Switch} from '@/components/base/switch/switch';
import {toast} from '@/components/base/toast/toast';
import {SurfaceCard, ToneChip} from '@/components/ui/common';
import {setAuthorizedContactAction} from '@/server/actions/partner';

export interface MemberRow {
  id: string;
  name: string;
  email: string;
  designation: string | null;
  memberRole: string;
  isAuthorizedContact: boolean;
  isActive: boolean;
  lastLogin: string;
}

export function MembersPanel({members, canManage}: {members: MemberRow[]; canManage: boolean}) {
  const router = useRouter();
  return (
    <SurfaceCard
      title="Organization members"
      subtitle="Authorized contacts can be named on expressions of interest and receive district correspondence. New members are added by the District CSR Cell on request."
    >
      <div className="flex flex-col divide-y divide-separator-border">
        {members.map((m) => (
          <div key={m.id} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-body-medium text-text-primary">
                {m.name}
                {m.designation ? ` · ${m.designation}` : ''}
              </span>
              <span className="text-caption-1-regular text-text-secondary">
                {m.email} · last sign-in {m.lastLogin}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {m.memberRole === 'ADMIN' ? <ToneChip tone="cyan" label="Org admin" /> : null}
              {!m.isActive ? <ToneChip tone="neutral" label="Inactive" /> : null}
              <Switch
                size="sm"
                isSelected={m.isAuthorizedContact}
                isDisabled={!canManage}
                onChange={async (checked) => {
                  const res = await setAuthorizedContactAction({memberId: m.id, isAuthorizedContact: checked});
                  if (!res.ok) toast.error(res.error);
                  else toast.success(res.message ?? 'Updated');
                  router.refresh();
                }}
              >
                Authorized contact
              </Switch>
            </div>
          </div>
        ))}
      </div>
    </SurfaceCard>
  );
}
