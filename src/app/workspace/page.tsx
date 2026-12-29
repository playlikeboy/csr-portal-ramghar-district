import {redirect} from 'next/navigation';
import {requirePageActor} from '@/server/authz';
import {landingPath} from '@/server/rbac';

/** Post-login landing: the page that was asked for when the role may open it, otherwise its own workspace. */
export default async function WorkspaceRedirect({searchParams}: {searchParams: Promise<{next?: string}>}) {
  const {next} = await searchParams;
  const actor = await requirePageActor({next: '/workspace'});
  redirect(landingPath(actor.role, next));
}
