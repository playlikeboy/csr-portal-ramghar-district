import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';

export const metadata: Metadata = {title: 'Terms of use'};

export default function TermsPage() {
  return (
    <ProsePage
      title="Terms of use"
      crumb="Terms"
      description="The basis on which the portal is offered and used."
      updated="December 2026"
      sections={[
        {
          heading: 'Purpose',
          paragraphs: [
            'Ramgarh CSR Connect is a coordination and transparency platform. It helps departments publish verified needs, helps companies and agencies discover them, and records partnerships, progress and results.',
          ],
        },
        {
          heading: 'No funds, no commitments',
          bullets: [
            {label: 'The portal does not collect, hold or transfer money.', description: 'All CSR funding flows directly under each company’s own CSR policy and board approvals.'},
            {label: 'An expression of interest is not a commitment.', description: 'Only a signed agreement recorded by the District CSR Cell creates a partnership record.'},
            {label: 'Approval for listing is not a CSR partnership.', description: 'It means the district considers the need valid and ready to be shown to potential partners.'},
            {label: 'Verification is not endorsement.', description: 'It confirms identity and registration documents only.'},
          ],
        },
        {
          heading: 'Your responsibilities',
          paragraphs: [
            'Provide accurate information, keep your password private, upload only documents you are authorised to share, and never upload personal data of beneficiaries. Accounts that misuse the portal may be suspended.',
          ],
        },
        {
          heading: 'Accuracy of information',
          paragraphs: [
            'Figures are shown as reported and, where stated, as verified by the district team. Each figure carries its definition. Demonstration data is labelled as such and must not be quoted as an official district record.',
          ],
        },
      ]}
    />
  );
}
