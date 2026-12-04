import {redirect} from 'next/navigation';
import {requirePageActor} from '@/server/authz';
import {homeForRole} from '@/server/rbac';

/** Post-login landing: sends each role to its own workspace. */
export default async function WorkspaceRedirect() {
  const actor = await requirePageActor({next: '/workspace'});
  redirect(homeForRole(actor.role));
}
