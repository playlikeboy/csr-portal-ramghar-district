import {Section} from '@astryxdesign/core/Section';
import {Grid} from '@astryxdesign/core/Grid';
import {VStack, HStack} from '@astryxdesign/core/Stack';
import {Text} from '@astryxdesign/core/Text';
import {Link} from '@astryxdesign/core/Link';
import {Divider} from '@astryxdesign/core/Divider';
import {Center} from '@astryxdesign/core/Center';
import {BrandMark} from '@/components/shell/brand-mark';
import {InstallAppButton} from '@/components/pwa/install-app';
import type {Dict} from '@/lib/i18n/dictionaries';

type FooterCol = {title: string; links: Array<{label: string; href: string; external?: boolean}>};

function footerColumns(t: Dict): FooterCol[] {
  const f = t.footer;
  return [
    {
      title: f.explore.title,
      links: [
        {label: f.explore.projects, href: '/projects'},
        {label: f.explore.map, href: '/map'},
        {label: f.explore.impact, href: '/impact'},
        {label: f.explore.partners, href: '/partners'},
        {label: f.explore.reports, href: '/reports'},
      ],
    },
    {
      title: f.initiative.title,
      links: [
        {label: f.initiative.about, href: '/about'},
        {label: f.initiative.concept, href: '/concept'},
        {label: f.initiative.national, href: '/national-context'},
        {label: f.initiative.guide, href: '/guide'},
        {label: f.initiative.contact, href: '/contact'},
      ],
    },
    {
      title: f.policies.title,
      links: [
        {label: f.policies.privacy, href: '/privacy'},
        {label: f.policies.terms, href: '/terms'},
        {label: f.policies.accessibility, href: '/accessibility'},
        {label: f.policies.disclaimer, href: '/disclaimer'},
      ],
    },
    {
      title: f.official.title,
      links: [
        {label: f.official.csrPortal, href: 'https://www.csr.gov.in', external: true},
        {label: f.official.mca, href: 'https://www.mca.gov.in', external: true},
        {label: f.official.district, href: 'https://ramgarh.nic.in', external: true},
        {label: f.official.jharkhand, href: 'https://www.jharkhand.gov.in', external: true},
      ],
    },
  ];
}

/** `t` comes from the server layout (getT), so the footer stays a Server Component. */
export function PublicFooter({disclaimer, t}: {disclaimer: string; t: Dict}) {
  const cols = footerColumns(t);
  return (
    <Section variant="muted" padding={8} dividers={['top']}>
      <Center axis="horizontal">
        <VStack gap={6} maxWidth={1200} width="100%">
          <Grid columns={{minWidth: 200, repeat: 'fit'}} gap={6}>
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <BrandMark size={28} />
                <Text weight="bold">{t.common.brand}</Text>
              </HStack>
              <Text type="supporting" as="p">
                {t.footer.tagline}
              </Text>
              <Text type="supporting" as="p">
                {t.footer.taglineOther}
              </Text>
              <HStack>
                <InstallAppButton />
              </HStack>
            </VStack>
            {cols.map((c) => (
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
              {t.footer.legal}
            </Text>
          </VStack>
        </VStack>
      </Center>
    </Section>
  );
}
