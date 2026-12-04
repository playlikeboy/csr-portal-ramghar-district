import type {Metadata} from 'next';
import {Link} from '@astryxdesign/core/Link';
import {Card} from '@astryxdesign/core/Card';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {ProsePage} from '@/components/public/prose';

export const metadata: Metadata = {title: 'National CSR context'};

export default function NationalContextPage() {
  return (
    <ProsePage
      title="National CSR context"
      crumb="National context"
      description="How a district platform fits alongside India’s statutory CSR framework and the National CSR Portal."
      sections={[
        {
          heading: 'The legal framework',
          paragraphs: [
            'Section 135 of the Companies Act, 2013 requires qualifying companies to spend on Corporate Social Responsibility activities under a board-approved CSR policy. The activities eligible for CSR are listed in Schedule VII of the Act, and the detailed rules are set out in the Companies (Corporate Social Responsibility Policy) Rules, 2014, as amended.',
            'Companies report their CSR spending to the Ministry of Corporate Affairs (MCA) as part of their statutory filings.',
          ],
        },
        {
          heading: 'The National CSR Portal',
          paragraphs: [
            <>
              The Ministry of Corporate Affairs publishes CSR data filed by companies on the{' '}
              <Link href="https://www.csr.gov.in" target="_blank">
                National CSR Portal (csr.gov.in)
              </Link>
              , with views by financial year, state, development sector and company. It tells you what was spent — after the fact, as filed by companies.
            </>,
            'This page deliberately quotes no national figures. Please read current numbers directly on the National CSR Portal, which is the authoritative source.',
          ],
        },
        {
          heading: 'What a district platform adds',
          bullets: [
            {label: 'Before spending: verified needs', description: 'A pipeline of department-verified, costed projects companies can choose from — information the national portal does not hold.'},
            {label: 'During delivery: progress', description: 'Milestones, evidence and reviewed expenditure, while work is happening rather than after the year closes.'},
            {label: 'After completion: local outcomes', description: 'Indicators with baselines, targets, methods and sources at block and panchayat level.'},
            {label: 'Coordination', description: 'Avoids duplicate funding of the same need and directs CSR to under-served blocks and sectors.'},
          ],
        },
        {
          heading: 'Alignment',
          paragraphs: [
            'Sectors on this portal map to Schedule VII categories so that projects supported here can be reported consistently by companies in their own MCA filings. The portal aligns with the Jharkhand CSR Policy and does not replace any statutory system or filing.',
          ],
        },
      ]}
      aside={
        <Card padding={5} variant="muted">
          <VStack gap={2}>
            <Text weight="semibold">Official resources</Text>
            <HStack gap={2} wrap="wrap">
              <Button label="National CSR Portal" href="https://www.csr.gov.in" target="_blank" />
              <Button label="Ministry of Corporate Affairs" href="https://www.mca.gov.in" target="_blank" />
              <Button label="Ramgarh district website" href="https://ramgarh.nic.in" target="_blank" />
            </HStack>
            <Text type="supporting" size="sm">
              External sites open in a new tab. Their content is the responsibility of their owners.
            </Text>
          </VStack>
        </Card>
      }
    />
  );
}
