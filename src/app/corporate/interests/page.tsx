import type {Metadata} from 'next';
import {requirePageActor} from '@/server/authz';
import {InterestsView} from '@/components/partner-workspace/views';

export const metadata: Metadata = {title: 'Our interests'};
type SP = Promise<Record<string, string | string[] | undefined>>;

export default async function Page({searchParams}: {searchParams: SP}) {
  const actor = await requirePageActor({workspace: 'corporate', permission: 'interest.view_own', next: '/corporate/interests'});
  return <InterestsView actor={actor} searchParams={await searchParams} projectBase="/corporate/projects" />;
}
