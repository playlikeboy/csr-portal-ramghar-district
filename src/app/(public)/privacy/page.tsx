import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';

export const metadata: Metadata = {title: 'Privacy notice'};

export default function PrivacyPage() {
  return (
    <ProsePage
      title="Privacy notice"
      crumb="Privacy"
      description="What this portal collects, why, and who can see it."
      updated="December 2026"
      sections={[
        {
          heading: 'What we collect',
          bullets: [
            {label: 'Account details', description: 'Name, work email, phone (optional), designation and organization for registered users.'},
            {label: 'Organization details', description: 'Registration numbers, CSR contact, sectors of interest and documents submitted for verification.'},
            {label: 'Activity records', description: 'Actions such as submissions, reviews, decisions and uploads are logged in an audit trail for accountability.'},
            {label: 'Contact messages', description: 'Name, email and message text sent through the contact form.'},
          ],
        },
        {
          heading: 'What we do not publish',
          paragraphs: [
            'The public website shows aggregate beneficiary counts only — never names or personal details of beneficiaries. Exact locations of schools, health facilities and other sensitive sites are shown only at block level. Internal review notes, restricted documents and contact details of officials are visible only to authorised roles.',
          ],
        },
        {
          heading: 'Who can see your data',
          paragraphs: [
            'Access is role-based. District officials see what their role requires; companies and agencies see only their own organization’s records plus public project information. Auditors have read-only access. System administrators manage accounts but cannot approve projects.',
          ],
        },
        {
          heading: 'Retention and your rights',
          paragraphs: [
            'Records are kept as long as required for public accountability and audit. You can ask the District CSR Cell to correct inaccurate information about you or your organization through the contact page.',
          ],
        },
        {
          heading: 'Cookies',
          paragraphs: ['Only essential cookies are used, to keep you signed in securely. No advertising or third-party tracking cookies are set.'],
        },
      ]}
    />
  );
}
