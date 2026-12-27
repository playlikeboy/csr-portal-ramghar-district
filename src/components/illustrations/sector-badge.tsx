import {cx} from '@/utils/cx';
import {Illustration} from '@/components/illustrations/illustration';

export const SECTOR_BADGE_SRC = {
  education: '/illustrations/badges/education.svg',
  health: '/illustrations/badges/health.svg',
  water: '/illustrations/badges/water.svg',
  environment: '/illustrations/badges/nature.svg',
  nature: '/illustrations/badges/nature.svg',
  livelihood: '/illustrations/badges/livelihood.svg',
  partnership: '/illustrations/badges/partnership.svg',
  verified: '/illustrations/badges/verified.svg',
  people: '/illustrations/badges/people.svg',
  value: '/illustrations/badges/value.svg',
} as const;

export type SectorBadgeKey = keyof typeof SECTOR_BADGE_SRC;

const SECTOR_ALIASES: Record<string, SectorBadgeKey> = {
  education: 'education',
  EDUCATION: 'education',
  health: 'health',
  healthcare: 'health',
  HEALTHCARE: 'health',
  nutrition: 'health',
  NUTRITION: 'health',
  water: 'water',
  water_sanitation: 'water',
  WATER_SANITATION: 'water',
  environment: 'environment',
  ENVIRONMENT: 'environment',
  nature: 'nature',
  livelihood: 'livelihood',
  livelihoods: 'livelihood',
  LIVELIHOODS: 'livelihood',
  women_empowerment: 'people',
  WOMEN_EMPOWERMENT: 'people',
  sports: 'people',
  SPORTS: 'people',
  rural_development: 'livelihood',
  RURAL_DEVELOPMENT: 'livelihood',
  partnership: 'partnership',
  verified: 'verified',
  people: 'people',
  value: 'value',
};

const DEFAULT_LABEL: Record<SectorBadgeKey, string> = {
  education: 'Education',
  health: 'Health',
  water: 'Water',
  environment: 'Environment',
  nature: 'Nature',
  livelihood: 'Livelihood',
  partnership: 'Partnership',
  verified: 'Verified',
  people: 'People',
  value: 'Value',
};

export function resolveSectorBadge(sector: string): SectorBadgeKey {
  const raw = sector.trim();
  if (raw in SECTOR_ALIASES) return SECTOR_ALIASES[raw];
  const normalized = raw.toLowerCase().replace(/[\s-]+/g, '_');
  if (normalized in SECTOR_ALIASES) return SECTOR_ALIASES[normalized];
  if (normalized.includes('educat')) return 'education';
  if (normalized.includes('health') || normalized.includes('nutrition')) return 'health';
  if (normalized.includes('water')) return 'water';
  if (normalized.includes('environ') || normalized.includes('nature') || normalized.includes('forest')) return 'nature';
  if (normalized.includes('livelihood') || normalized.includes('rural')) return 'livelihood';
  if (normalized.includes('partner')) return 'partnership';
  if (normalized.includes('verif')) return 'verified';
  if (normalized.includes('people') || normalized.includes('women') || normalized.includes('sport')) return 'people';
  if (normalized.includes('value')) return 'value';
  return 'partnership';
}

export type SectorBadgeProps = {
  sector: string;
  label?: string;
  showLabel?: boolean;
  className?: string;
  badgeClassName?: string;
  labelClassName?: string;
  width?: number;
  height?: number;
};

/** Sector or status badge using public SVG URLs, with an optional text label. */
export function SectorBadge({
  sector,
  label,
  showLabel = true,
  className,
  badgeClassName,
  labelClassName,
  width = 72,
  height = 48,
}: SectorBadgeProps) {
  const key = resolveSectorBadge(sector);
  const src = SECTOR_BADGE_SRC[key];
  const text = label ?? DEFAULT_LABEL[key];

  return (
    <span className={cx('inline-flex min-w-0 items-center gap-2', className)}>
      <Illustration
        src={src}
        alt={showLabel ? '' : text}
        width={width}
        height={height}
        className={cx('h-12 w-[4.5rem] shrink-0', badgeClassName)}
        aria-hidden={showLabel ? true : undefined}
      />
      {showLabel ? (
        <span className={cx('min-w-0 truncate text-body-2-medium text-text-primary', labelClassName)}>{text}</span>
      ) : null}
    </span>
  );
}
