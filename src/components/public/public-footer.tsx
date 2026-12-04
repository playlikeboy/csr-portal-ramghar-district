import {Section} from '@astryxdesign/core/Section';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Divider} from '@astryxdesign/core/Divider';
import {Center} from '@astryxdesign/core/Center';
import {BrandMark} from '@/components/shell/brand-mark';

const COLS: Array<{title: string; links: Array<{label: string; href: string; external?: boolean}>}> = [
  {
    title: 'Explore',
    links: [
      {label: 'Project directory', href: '/projects'},
      {label: 'District map', href: '/map'},
      {label: 'Impact dashboard', href: '/impact'},
      {label: 'Verified partners', href: '/partners'},
      {label: 'Reports & downloads', href: '/reports'},
    ],
  },
  {
    title: 'The initiative',
    links: [
      {label: 'About the portal', href: '/about'},
      {label: 'Concept note & data flow', href: '/concept'},
      {label: 'National CSR context', href: '/national-context'},
      {label: 'Portal guide', href: '/guide'},
      {label: 'Contact the CSR Cell', href: '/contact'},
    ],
  },
  {
    title: 'Policies',
    links: [
      {label: 'Privacy policy', href: '/privacy'},
      {label: 'Terms of use', href: '/terms'},
      {label: 'Accessibility', href: '/accessibility'},
      {label: 'Disclaimer', href: '/disclaimer'},
    ],
  },
  {
    title: 'Official resources',
    links: [
      {label: 'National CSR Portal (MCA)', href: 'https://www.csr.gov.in', external: true},
      {label: 'Ministry of Corporate Affairs', href: 'https://www.mca.gov.in', external: true},
      {label: 'Ramgarh district website', href: 'https://ramgarh.nic.in', external: true},
      {label: 'Government of Jharkhand', href: 'https://www.jharkhand.gov.in', external: true},
    ],
  },
];

export function PublicFooter({disclaimer}: {disclaimer: string}) {
  return (
    <Section variant="muted" padding={8} dividers={['top']}>
      <Center axis="horizontal">
        <VStack gap={6} maxWidth={1200} width="100%">
          <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={6}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <BrandMark size={28} />
                <Text weight="bold">Ramgarh CSR Connect</Text>
              </HStack>
              <Text type="supporting" as="p">
                One District. One Platform. Collaborative Development. Measurable Impact.
              </Text>
              <Text type="supporting" as="p">
                एक ज़िला · एक मंच · साझा विकास · मापने योग्य प्रभाव
              </Text>
            </VStack>
            {COLS.map((c) => (
              <VStack gap={2} key={c.title}>
                <Text weight="semibold">{c.title}</Text>
                {c.links.map((l) => (
                  <Link key={l.href} href={l.href} type="supporting" isExternalLink={l.external}>
                    {l.label}
                  </Link>
                ))}
              </VStack>
            ))}
          </Grid>
          <Divider />
          <VStack gap={1}>
            <Text type="supporting" size="sm" as="p">
              {disclaimer}
            </Text>
            <Text type="supporting" size="sm" as="p">
              The portal facilitates discovery and coordination only. It does not receive, hold or disburse CSR funds, and it cannot require any company to
              allocate CSR spending. Companies remain responsible for their own CSR eligibility, board approvals and statutory compliance under the Companies Act,
              2013. CSR and DMFT records are kept separate.
            </Text>
          </VStack>
        </VStack>
      </Center>
    </Section>
  );
}
