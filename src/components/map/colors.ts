import type {Sector} from '@/server/db/schema';

/** Astryx categorical data colours per sector (resolved by the browser in SVG). */
export const SECTOR_COLOR_VAR: Record<Sector, string> = {
  EDUCATION: 'var(--color-data-categorical-blue)',
  HEALTHCARE: 'var(--color-data-categorical-red)',
  NUTRITION: 'var(--color-data-categorical-orange)',
  WATER_SANITATION: 'var(--color-data-categorical-cyan)',
  ENVIRONMENT: 'var(--color-data-categorical-green)',
  LIVELIHOODS: 'var(--color-data-categorical-brown)',
  WOMEN_EMPOWERMENT: 'var(--color-data-categorical-pink)',
  SPORTS: 'var(--color-data-categorical-purple)',
  RURAL_DEVELOPMENT: 'var(--color-data-categorical-teal)',
};
