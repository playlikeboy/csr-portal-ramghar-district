import {redirect} from 'next/navigation';

/** Organizations are split by kind; this route keeps old links working. */
export default function OrganizationsIndex() {
  redirect('/admin/corporates');
}
