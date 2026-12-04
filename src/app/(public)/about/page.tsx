import type {Metadata} from 'next';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack} from '@astryxdesign/core/Stack';
import {Card} from '@astryxdesign/core/Card';
import {Heading} from '@astryxdesign/core/Heading';
import {Text} from '@astryxdesign/core/Text';
import {Button} from '@astryxdesign/core/Button';
import {HStack} from '@astryxdesign/core/Stack';
import {ProsePage} from '@/components/public/prose';

export const metadata: Metadata = {title: 'About the initiative'};

const ROLES = [
  {title: 'Line departments', text: 'Identify and document local needs with cost estimates, locations and beneficiary methods. Report progress once work starts.'},
  {title: 'District CSR Cell', text: 'Screens proposals, coordinates verification, facilitates partner conversations and reviews monitoring reports.'},
  {title: 'Competent authority', text: 'Records the approval-for-listing decision with an order reference. Nothing is published without it.'},
  {title: 'Companies', text: 'Discover verified needs that match their CSR policy and express interest. Commitments stay under their own board approvals.'},
  {title: 'Implementing agencies', text: 'Deliver projects on the ground and report milestones, expenditure and results with evidence.'},
  {title: 'Citizens', text: 'See what is planned and delivered in their block — with every figure explained.'},
];

export default function AboutPage() {
  return (
    <ProsePage
      title="About Ramgarh CSR Connect"
      crumb="About"
      description="A single district platform that turns verified local needs into documented CSR partnerships and measurable results."
      sections={[
        {
          heading: 'Why a district CSR platform',
          paragraphs: [
            'Ramgarh is home to significant industrial and mining activity, and many companies operating in the district carry CSR obligations under Section 135 of the Companies Act, 2013. Development needs, however, are spread across departments, files and conversations. Companies struggle to find verified, ready-to-fund projects; departments struggle to reach the right partners; and results are hard to follow after work begins.',
            'Ramgarh CSR Connect brings this together: one project bank, one review process, one place to follow progress — aligned with the Jharkhand CSR Policy and complementary to the National CSR Portal.',
          ],
        },
        {
          heading: 'Principles',
          bullets: [
            {label: 'A human decision at every gate', description: 'Software records decisions; it never makes them.'},
            {label: 'Every figure has a definition', description: 'Estimated, committed, released, reported and verified amounts are never mixed.'},
            {label: 'Privacy by design', description: 'No beneficiary names; sensitive sites shown only at block level.'},
            {label: 'No money moves through the portal', description: 'It coordinates and documents; funding stays between partners.'},
            {label: 'Open by default', description: 'Approved projects, progress and results are public and downloadable.'},
          ],
        },
      ]}
      aside={
        <VStack gap={4}>
          <Heading level={2}>Who does what</Heading>
          <Grid columns={{minWidth: 260, repeat: 'fill'}} gap={4}>
            {ROLES.map((r) => (
              <Card key={r.title} padding={5}>
                <VStack gap={1}>
                  <Text weight="semibold">{r.title}</Text>
                  <Text type="supporting" as="p">
                    {r.text}
                  </Text>
                </VStack>
              </Card>
            ))}
          </Grid>
          <HStack gap={3} wrap="wrap">
            <Button label="How data flows through the portal" variant="primary" href="/concept" />
            <Button label="National CSR context" href="/national-context" />
            <Button label="Explore projects" href="/projects" />
          </HStack>
        </VStack>
      }
    />
  );
}
