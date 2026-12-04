import type {Metadata} from 'next';
import {ProsePage} from '@/components/public/prose';

export const metadata: Metadata = {title: 'Disclaimer'};

export default function DisclaimerPage() {
  return (
    <ProsePage
      title="Disclaimer"
      crumb="Disclaimer"
      updated="December 2026"
      sections={[
        {
          heading: 'Status of this portal',
          paragraphs: [
            'Ramgarh CSR Connect is a proposed district coordination platform prepared for consideration by the Office of the Deputy Commissioner, Ramgarh. Until formally adopted, it does not represent an official position, order or endorsement of the district administration or the Government of Jharkhand.',
          ],
        },
        {
          heading: 'Demonstration data',
          paragraphs: [
            'Records labelled “Illustrative Demo Data — Not a Verified District Record” are fictional. Organization names in demonstration records are invented. Map positions and block areas are approximate and must not be used for any administrative purpose.',
          ],
        },
        {
          heading: 'Relationship with national systems',
          paragraphs: [
            'Companies remain responsible for their statutory CSR compliance and filings with the Ministry of Corporate Affairs. This portal complements, and does not replace, the National CSR Portal or any statutory system.',
          ],
        },
        {
          heading: 'External links',
          paragraphs: ['Links to other websites are provided for convenience. The district is not responsible for their content or availability.'],
        },
      ]}
    />
  );
}
