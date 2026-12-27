import type {ComponentType} from 'react';
import {
  RiBankLine,
  RiBuilding2Line,
  RiCheckboxCircleLine,
  RiCommunityLine,
  RiFileList3Line,
  RiFlagLine,
  RiGovernmentLine,
  RiHandHeartLine,
  RiMapPinLine,
  RiTeamLine,
  RiUserSearchLine,
} from '@remixicon/react';
import type {Locale} from '@/lib/i18n/config';
import {formatINRCompact, formatNumber} from '@/lib/format';
import {Illustration, SectorBadge as IllustrationSectorBadge} from '@/components/illustrations';
import {cx} from '@/utils/cx';

type Icon = ComponentType<{className?: string; 'aria-hidden'?: boolean | 'true' | 'false'}>;

/** Both `getPublicStats().finance` and impact `a.finance` keys are accepted. */
export type PublicFinanceLike = {
  estimated?: number;
  approved?: number;
  csrCommitment?: number;
  commit?: number;
  fundsReleased?: number;
  released?: number;
  expenditureReported?: number;
  reported?: number;
  expenditureVerified?: number;
  verified?: number;
  otherSchemeFunding?: number;
  other?: number;
};

export type DistrictSnapshotStats = {
  publishedProjects: number;
  openForPartnership: number;
  underImplementation: number;
  completed: number;
  verifiedOrganizations: number;
  targetBeneficiaries: number;
  finance: PublicFinanceLike;
};

const COPY = {
  en: {
    howTitle: 'How a CSR project moves in Ramgarh',
    howLead: 'Every listed work follows the same recorded path, from a local need to a result the public can check.',
    snapshotTitle: 'District CSR at a glance',
    snapshotLead: 'Live counts from published projects. Figures stay separate and are never added into one total.',
    people: 'People expected to benefit',
    works: 'Published works',
    open: 'Open for partnership',
    doing: 'In implementation',
    done: 'Completed',
    partners: 'Verified partners',
    estimated: 'Estimated cost',
    committed: 'CSR committed',
    released: 'Funds released',
    reported: 'Expenditure reported',
    verified: 'Expenditure verified',
    moneyTitle: 'Money is tracked in separate stages',
    moneyLead: 'Estimated, committed, released, reported and verified amounts stay in their own columns.',
    whoTitle: 'Who sits around a project',
    whoLead: 'The District CSR Cell coordinates the record. Each office keeps its own decision.',
    pathTitle: 'How a company joins a project',
    pathLead: 'Interest is a conversation. A partnership is a recorded agreement. Funds stay with the partners.',
    rolesTitle: 'Where each role starts',
    rolesLead: 'Use the guide for the full steps. This map shows the first place each role looks.',
    coverageTitle: 'Works across the six blocks',
    coverageLead: 'Each bar is the share of listed projects in that block. Counts stay with the block, not a district total.',
    coverageEmpty: 'No listed works in this view.',
    stages: [
      {title: 'Need written', who: 'Department', what: 'A local need is written with place, cost and expected beneficiaries.'},
      {title: 'Checked', who: 'Reviewer', what: 'The department checks the site, cost and files, then verifies or returns it.'},
      {title: 'Recommended', who: 'CSR Cell', what: 'The nodal officer reviews the verified proposal and recommends it.'},
      {title: 'Decided', who: 'Competent authority', what: 'Approval or rejection is recorded with a formal order reference.'},
      {title: 'Listed', who: 'District team', what: 'Approved projects appear in the public project bank.'},
      {title: 'Partnered', who: 'Company', what: 'A company shows interest. A signed agreement is recorded separately.'},
      {title: 'Delivered', who: 'Agency', what: 'The implementing agency reports milestones, photos and spending.'},
      {title: 'Measured', who: 'District', what: 'Progress, expenditure and impact are accepted or returned for correction.'},
    ],
    stakeholders: [
      {title: 'Departments', text: 'Write the need and follow the work.'},
      {title: 'CSR Cell', text: 'Keeps the district record and reviews reports.'},
      {title: 'Competent authority', text: 'Records the listing decision.'},
      {title: 'Companies', text: 'Find checked needs and show interest.'},
      {title: 'Agencies', text: 'Deliver the work and report results.'},
      {title: 'Citizens', text: 'See what is planned and what is done.'},
    ],
    partnerSteps: [
      {title: 'Discover', text: 'Filter the public project bank by block, sector and status.'},
      {title: 'Show interest', text: 'Ask to discuss a listed work. This is not a fund transfer.'},
      {title: 'Agree', text: 'A partnership is recorded after both sides confirm the terms.'},
      {title: 'Report', text: 'Progress, spending and results stay on the project record.'},
    ],
    roleCards: [
      {title: 'Visitor', text: 'Start with Projects, Map and Impact.'},
      {title: 'Company', text: 'Open Funds sent and Discover projects.'},
      {title: 'Agency', text: 'Submit progress on assigned works.'},
      {title: 'Department', text: 'Create a proposal or open the review queue.'},
      {title: 'CSR Nodal', text: 'Use the control panel, funds and review queue.'},
      {title: 'DC office', text: 'Read the executive workbench and sanction queue.'},
    ],
  },
  hi: {
    howTitle: 'रामगढ़ में CSR परियोजना कैसे आगे बढ़ती है',
    howLead: 'हर सूचीबद्ध कार्य एक ही दर्ज क्रम से चलता है — स्थानीय जरूरत से लेकर उस परिणाम तक जिसे जनता जाँच सके।',
    snapshotTitle: 'ज़िला CSR एक नज़र में',
    snapshotLead: 'प्रकाशित परियोजनाओं की जीवंत गिनती। आँकड़े अलग रहते हैं और एक योग में नहीं जोड़े जाते।',
    people: 'लाभ पाने वाले अपेक्षित लोग',
    works: 'प्रकाशित कार्य',
    open: 'साझेदारी के लिए खुले',
    doing: 'क्रियान्वयन में',
    done: 'पूर्ण',
    partners: 'सत्यापित साझेदार',
    estimated: 'अनुमानित लागत',
    committed: 'CSR प्रतिबद्ध',
    released: 'जारी राशि',
    reported: 'रिपोर्ट किया व्यय',
    verified: 'सत्यापित व्यय',
    moneyTitle: 'धनराशि अलग-अलग चरणों में दर्ज होती है',
    moneyLead: 'अनुमानित, प्रतिबद्ध, जारी, रिपोर्ट और सत्यापित राशि अपनी-अपनी कतार में रहती है।',
    whoTitle: 'परियोजना के आसपास कौन है',
    whoLead: 'ज़िला CSR प्रकोष्ठ अभिलेख रखता है। प्रत्येक कार्यालय अपना निर्णय स्वयं दर्ज करता है।',
    pathTitle: 'कंपनी परियोजना से कैसे जुड़ती है',
    pathLead: 'रुचि एक बातचीत है। साझेदारी एक दर्ज समझौता है। धन साझेदारों के पास रहता है।',
    rolesTitle: 'हर भूमिका कहाँ से शुरू करती है',
    rolesLead: 'पूरे चरण गाइड में हैं। यह मानचित्र दिखाता है कि हर भूमिका पहले कहाँ देखती है।',
    coverageTitle: 'छह प्रखंडों में कार्य',
    coverageLead: 'हर पट्टी उस प्रखंड में सूचीबद्ध परियोजनाओं का हिस्सा है। गिनती प्रखंड के साथ रहती है, ज़िला योग नहीं।',
    coverageEmpty: 'इस दृश्य में कोई सूचीबद्ध कार्य नहीं।',
    stages: [
      {title: 'जरूरत लिखी गई', who: 'विभाग', what: 'स्थान, लागत और अपेक्षित लाभार्थियों के साथ स्थानीय जरूरत दर्ज होती है।'},
      {title: 'जाँच', who: 'समीक्षक', what: 'विभाग स्थल, लागत और फ़ाइलें जाँचकर सत्यापित या वापस करता है।'},
      {title: 'अनुशंसा', who: 'CSR प्रकोष्ठ', what: 'नोडल अधिकारी सत्यापित प्रस्ताव देखकर अनुशंसा करता है।'},
      {title: 'निर्णय', who: 'सक्षम प्राधिकारी', what: 'स्वीकृति या अस्वीकृति औपचारिक आदेश संख्या के साथ दर्ज होती है।'},
      {title: 'सूचीबद्ध', who: 'ज़िला दल', what: 'स्वीकृत परियोजनाएँ सार्वजनिक परियोजना बैंक में आती हैं।'},
      {title: 'साझेदारी', who: 'कंपनी', what: 'कंपनी रुचि दिखाती है। हस्ताक्षरित समझौता अलग दर्ज होता है।'},
      {title: 'क्रियान्वयन', who: 'एजेंसी', what: 'कार्यान्वयन एजेंसी मील के पत्थर, फ़ोटो और व्यय रिपोर्ट करती है।'},
      {title: 'माप', who: 'ज़िला', what: 'प्रगति, व्यय और प्रभाव स्वीकार या सुधार के लिए लौटाए जाते हैं।'},
    ],
    stakeholders: [
      {title: 'विभाग', text: 'जरूरत लिखते हैं और कार्य देखते हैं।'},
      {title: 'CSR प्रकोष्ठ', text: 'ज़िला अभिलेख रखता है और रिपोर्ट जाँचता है।'},
      {title: 'सक्षम प्राधिकारी', text: 'सूची का निर्णय दर्ज करता है।'},
      {title: 'कंपनियाँ', text: 'जाँची गई जरूरतें खोजती हैं और रुचि दिखाती हैं।'},
      {title: 'एजेंसियाँ', text: 'कार्य पूरा करती हैं और परिणाम बताती हैं।'},
      {title: 'नागरिक', text: 'देखते हैं कि क्या योजना है और क्या पूरा हुआ।'},
    ],
    partnerSteps: [
      {title: 'खोजें', text: 'प्रखंड, क्षेत्र और स्थिति से सार्वजनिक परियोजना बैंक छानें।'},
      {title: 'रुचि दिखाएँ', text: 'सूचीबद्ध कार्य पर बात करने का अनुरोध करें। यह धन हस्तांतरण नहीं है।'},
      {title: 'समझौता', text: 'दोनों पक्ष शर्तें मानने के बाद साझेदारी दर्ज होती है।'},
      {title: 'रिपोर्ट', text: 'प्रगति, व्यय और परिणाम परियोजना अभिलेख पर रहते हैं।'},
    ],
    roleCards: [
      {title: 'आगंतुक', text: 'परियोजनाएँ, मानचित्र और प्रभाव से शुरू करें।'},
      {title: 'कंपनी', text: 'भेजी गई राशि और परियोजना खोज खोलें।'},
      {title: 'एजेंसी', text: 'सौंपे गए कार्यों की प्रगति भेजें।'},
      {title: 'विभाग', text: 'प्रस्ताव बनाएँ या समीक्षा कतार खोलें।'},
      {title: 'CSR नोडल', text: 'नियंत्रण कक्ष, निधि और समीक्षा कतार देखें।'},
      {title: 'डीसी कार्यालय', text: 'कार्यपट और मंजूरी कतार पढ़ें।'},
    ],
  },
} as const;

const STAGE_ICONS: Icon[] = [
  RiFileList3Line,
  RiUserSearchLine,
  RiGovernmentLine,
  RiFlagLine,
  RiMapPinLine,
  RiHandHeartLine,
  RiTeamLine,
  RiCheckboxCircleLine,
];

const STAKE_ICONS: Icon[] = [RiGovernmentLine, RiCommunityLine, RiFlagLine, RiBuilding2Line, RiTeamLine, RiUserSearchLine];

const STAKE_BADGES = ['people', 'verified', 'value', 'partnership', 'livelihood', 'people'] as const;
const ROLE_BADGES = ['people', 'partnership', 'livelihood', 'education', 'verified', 'value'] as const;

const FRAME = 'm-0 flex w-full min-w-0 max-w-full flex-col gap-4 overflow-hidden';

function copyOf(locale: Locale) {
  return COPY[locale] ?? COPY.en;
}

function asFinite(value: unknown): number | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  const n = Number(value);
  return Number.isFinite(n) ? n : undefined;
}

function firstNumber(...values: unknown[]): number | undefined {
  for (const value of values) {
    const n = asFinite(value);
    if (n !== undefined) return n;
  }
  return undefined;
}

/** Map stats (`csrCommitment`) and impact (`commit`) keys onto the five money lanes. */
export function financeLanesFrom(finance?: PublicFinanceLike) {
  return {
    estimated: firstNumber(finance?.estimated),
    committed: firstNumber(finance?.csrCommitment, finance?.commit),
    released: firstNumber(finance?.fundsReleased, finance?.released),
    reported: firstNumber(finance?.expenditureReported, finance?.reported),
    verified: firstNumber(finance?.expenditureVerified, finance?.verified),
  };
}

export function LifecycleInfographic({locale, className}: {locale: Locale; className?: string}) {
  const c = copyOf(locale);
  return (
    <figure className={cx(FRAME, className)}>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.howTitle}</h2>
        <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.howLead}</p>
      </figcaption>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {c.stages.map((stage, index) => {
          const Icon = STAGE_ICONS[index] ?? RiFileList3Line;
          return (
            <li key={stage.title} className="relative flex min-w-0 gap-3 border border-border-button-default bg-background-primary-default p-3.5">
              <div className="flex shrink-0 flex-col items-center gap-2">
                <span className="inline-flex size-10 items-center justify-center border border-portal-navy bg-portal-navy text-portal-navy-foreground">
                  <Icon className="size-5" aria-hidden />
                </span>
                <span className="font-mono text-caption-1-semibold text-portal-active">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="break-words text-body-medium font-semibold text-text-primary">{stage.title}</p>
                <p className="break-words text-caption-1-semibold text-portal-active">{stage.who}</p>
                <p className="mt-1 break-words text-caption-1-regular text-text-secondary">{stage.what}</p>
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

export function StakeholderInfographic({locale, className}: {locale: Locale; className?: string}) {
  const c = copyOf(locale);
  return (
    <figure className={cx(FRAME, className)}>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.whoTitle}</h2>
        <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.whoLead}</p>
      </figcaption>
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-3 lg:items-stretch">
        <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {c.stakeholders.slice(0, 3).map((item, index) => (
            <StakeCard
              key={item.title}
              icon={STAKE_ICONS[index]}
              badge={STAKE_BADGES[index]}
              title={item.title}
              text={item.text}
            />
          ))}
        </ul>
        <div className="flex min-h-32 min-w-0 flex-col items-center justify-center border-2 border-portal-navy bg-portal-navy px-4 py-6 text-center text-portal-navy-foreground lg:order-none">
          <Illustration
            src="/illustrations/badges/partnership.svg"
            alt=""
            aria-hidden
            width={48}
            height={32}
            className="mb-2 h-10 w-14 object-contain"
          />
          <p className="break-words text-headline-medium">{locale === 'hi' ? 'रामगढ़ CSR कनेक्ट' : 'Ramgarh CSR Connect'}</p>
          <p className="mt-1 break-words text-caption-1-regular text-portal-navy-foreground/80">
            {locale === 'hi' ? 'एक ज़िला अभिलेख' : 'One district record'}
          </p>
        </div>
        <ul className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-1">
          {c.stakeholders.slice(3).map((item, index) => (
            <StakeCard
              key={item.title}
              icon={STAKE_ICONS[index + 3]}
              badge={STAKE_BADGES[index + 3]}
              title={item.title}
              text={item.text}
            />
          ))}
        </ul>
      </div>
    </figure>
  );
}

function StakeCard({
  icon: Icon,
  badge,
  title,
  text,
}: {
  icon: Icon;
  badge?: (typeof STAKE_BADGES)[number];
  title: string;
  text: string;
}) {
  return (
    <li className="flex min-w-0 items-start gap-3 border border-border-button-default bg-background-primary-default p-3.5">
      {badge ? (
        <IllustrationSectorBadge
          sector={badge}
          showLabel={false}
          width={40}
          height={28}
          badgeClassName="h-8 w-11"
        />
      ) : (
        <span className="inline-flex size-9 shrink-0 items-center justify-center border border-border-button-default bg-background-secondary-default text-portal-active">
          <Icon className="size-4.5" aria-hidden />
        </span>
      )}
      <span className="min-w-0">
        <span className="block break-words text-body-medium font-semibold text-text-primary">{title}</span>
        <span className="block break-words text-caption-1-regular text-text-secondary">{text}</span>
      </span>
    </li>
  );
}

export function FinanceTrailInfographic({
  locale,
  finance,
  className,
}: {
  locale: Locale;
  finance?: PublicFinanceLike;
  className?: string;
}) {
  const c = copyOf(locale);
  const mapped = financeLanesFrom(finance);
  const lanes = [
    {label: c.estimated, value: mapped.estimated, icon: RiFileList3Line},
    {label: c.committed, value: mapped.committed, icon: RiHandHeartLine},
    {label: c.released, value: mapped.released, icon: RiBankLine},
    {label: c.reported, value: mapped.reported, icon: RiTeamLine},
    {label: c.verified, value: mapped.verified, icon: RiCheckboxCircleLine},
  ];
  const max = Math.max(1, ...lanes.map((l) => Number(l.value ?? 0)));
  return (
    <figure className={cx(FRAME, className)}>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.moneyTitle}</h2>
        <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.moneyLead}</p>
      </figcaption>
      <ol className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-5">
        {lanes.map((lane, index) => {
          const Icon = lane.icon;
          const n = Number(lane.value ?? 0);
          const width = `${Math.max(8, Math.round((n / max) * 100))}%`;
          return (
            <li key={lane.label} className="flex min-w-0 flex-col gap-2 border border-border-button-default bg-background-primary-default p-3">
              <div className="flex items-center justify-between gap-2">
                <Icon className="size-4.5 shrink-0 text-portal-active" aria-hidden />
                <span className="font-mono text-caption-1-semibold text-text-tertiary">{String(index + 1).padStart(2, '0')}</span>
              </div>
              <p className="break-words text-caption-1-semibold text-text-secondary">{lane.label}</p>
              <p className="min-w-0 break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums">
                {lane.value === undefined ? '—' : formatINRCompact(n)}
              </p>
              <div className="h-1.5 w-full overflow-hidden bg-background-tertiary-default" aria-hidden>
                <div className="h-full max-w-full bg-portal-active" style={{width: lane.value === undefined ? '18%' : width}} />
              </div>
            </li>
          );
        })}
      </ol>
    </figure>
  );
}

export function DistrictSnapshotInfographic({
  locale,
  stats,
  className,
}: {
  locale: Locale;
  stats: DistrictSnapshotStats;
  className?: string;
}) {
  const c = copyOf(locale);
  const tiles = [
    {label: c.works, value: formatNumber(stats.publishedProjects), icon: RiFileList3Line},
    {label: c.open, value: formatNumber(stats.openForPartnership), icon: RiHandHeartLine},
    {label: c.doing, value: formatNumber(stats.underImplementation), icon: RiTeamLine},
    {label: c.done, value: formatNumber(stats.completed), icon: RiCheckboxCircleLine},
    {label: c.partners, value: formatNumber(stats.verifiedOrganizations), icon: RiBuilding2Line},
    {label: c.people, value: formatNumber(stats.targetBeneficiaries), icon: RiCommunityLine},
  ];
  const statusTotal = Math.max(1, stats.openForPartnership + stats.underImplementation + stats.completed);
  const openPct = Math.max(0, (stats.openForPartnership / statusTotal) * 100);
  const doingPct = Math.max(0, (stats.underImplementation / statusTotal) * 100);
  const donePct = Math.max(0, (stats.completed / statusTotal) * 100);
  return (
    <section className={cx('w-full min-w-0 overflow-hidden border-y border-separator-border bg-background-secondary-default px-4 py-8 sm:px-6', className)}>
      <div className="mx-auto flex w-full min-w-0 max-w-[1240px] flex-col gap-6">
        <div className="flex min-w-0 flex-col gap-1">
          <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.snapshotTitle}</h2>
          <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.snapshotLead}</p>
        </div>
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {tiles.map((tile) => {
            const Icon = tile.icon;
            return (
              <li key={tile.label} className="flex min-w-0 flex-col gap-2 border border-border-button-default bg-background-primary-default p-3.5">
                <Icon className="size-5 shrink-0 text-portal-active" aria-hidden />
                <span className="min-w-0 break-words font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums">{tile.value}</span>
                <span className="break-words text-caption-1-regular text-text-secondary">{tile.label}</span>
              </li>
            );
          })}
        </ul>
        <div className="flex h-3 w-full overflow-hidden border border-border-button-default" role="img" aria-label={c.snapshotTitle}>
          <span className="min-w-0 bg-portal-active" style={{width: `${openPct}%`}} />
          <span className="min-w-0 bg-portal-navy" style={{width: `${doingPct}%`}} />
          <span className="min-w-0 bg-[#9ab858]" style={{width: `${donePct}%`}} />
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-2 text-caption-1-regular text-text-secondary">
          <li className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 bg-portal-active" /> <span className="break-words">{c.open}</span>
          </li>
          <li className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 bg-portal-navy" /> <span className="break-words">{c.doing}</span>
          </li>
          <li className="flex min-w-0 items-center gap-2">
            <span className="size-2.5 shrink-0 bg-[#9ab858]" /> <span className="break-words">{c.done}</span>
          </li>
        </ul>
        <FinanceTrailInfographic locale={locale} finance={stats.finance} />
        <LifecycleInfographic locale={locale} />
      </div>
    </section>
  );
}

export function PartnershipPathInfographic({locale, className}: {locale: Locale; className?: string}) {
  const c = copyOf(locale);
  return (
    <figure className={cx(FRAME, className)}>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.pathTitle}</h2>
        <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.pathLead}</p>
      </figcaption>
      <ol className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {c.partnerSteps.map((step, index) => (
          <li key={step.title} className="flex min-w-0 flex-col border border-border-button-default bg-background-primary-default p-4">
            <span className="mb-3 inline-flex size-9 shrink-0 items-center justify-center border border-portal-navy bg-portal-navy font-mono text-caption-1-semibold text-portal-navy-foreground">
              {index + 1}
            </span>
            <p className="break-words text-body-medium font-semibold text-text-primary">{step.title}</p>
            <p className="mt-1 break-words text-caption-1-regular text-text-secondary">{step.text}</p>
          </li>
        ))}
      </ol>
    </figure>
  );
}

export function RoleStartInfographic({locale, className}: {locale: Locale; className?: string}) {
  const c = copyOf(locale);
  return (
    <figure className={cx(FRAME, className)}>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.rolesTitle}</h2>
        <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.rolesLead}</p>
      </figcaption>
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {c.roleCards.map((card, index) => (
          <li key={card.title} className="min-w-0 border border-border-button-default bg-background-primary-default p-4">
            <IllustrationSectorBadge
              sector={ROLE_BADGES[index] ?? 'people'}
              showLabel={false}
              width={48}
              height={32}
              badgeClassName="mb-2 h-9 w-12"
            />
            <p className="break-words text-body-medium font-semibold text-text-primary">{card.title}</p>
            <p className="mt-1 break-words text-caption-1-regular text-text-secondary">{card.text}</p>
          </li>
        ))}
      </ul>
    </figure>
  );
}

export function BlockCoverageInfographic({
  locale,
  blocks,
  className,
}: {
  locale: Locale;
  blocks: Array<{name: string; count: number}>;
  className?: string;
}) {
  const c = copyOf(locale);
  const max = Math.max(1, ...blocks.map((b) => b.count));
  const total = blocks.reduce((s, b) => s + b.count, 0);
  return (
    <figure className={cx(FRAME, className)}>
      <figcaption className="flex min-w-0 flex-col gap-1">
        <h2 className="text-balance break-words text-title-2-semibold text-text-primary">{c.coverageTitle}</h2>
        <p className="max-w-3xl break-words text-body-regular text-text-secondary">{c.coverageLead}</p>
      </figcaption>
      {total === 0 ? (
        <p className="break-words text-body-regular text-text-secondary">{c.coverageEmpty}</p>
      ) : (
        <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {blocks.map((block) => (
            <li key={block.name} className="flex min-w-0 flex-col gap-2 border border-border-button-default bg-background-primary-default p-3">
              <div className="flex min-w-0 items-baseline justify-between gap-2">
                <span className="min-w-0 break-words text-body-medium font-semibold text-text-primary">{block.name}</span>
                <span className="shrink-0 font-mono text-title-3-semibold text-portal-kpi-accent tabular-nums">{formatNumber(block.count)}</span>
              </div>
              <div className="h-1.5 w-full overflow-hidden bg-background-tertiary-default" aria-hidden>
                <div className="h-full max-w-full bg-portal-active" style={{width: `${Math.max(block.count > 0 ? 8 : 0, Math.round((block.count / max) * 100))}%`}} />
              </div>
            </li>
          ))}
        </ul>
      )}
    </figure>
  );
}
