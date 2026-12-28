import type {Sector} from '@/server/db/schema';

/** BoardUI palette variables per sector (resolved by browser in SVG/Canvas). */
export const SECTOR_COLOR_VAR: Record<Sector, string> = {
  EDUCATION: 'var(--color-blue-500)',
  HEALTHCARE: 'var(--color-red-500)',
  NUTRITION: 'var(--color-orange-500)',
  WATER_SANITATION: 'var(--color-cyan-500)',
  ENVIRONMENT: 'var(--color-green-500)',
  LIVELIHOODS: 'var(--color-amber-600)',
  WOMEN_EMPOWERMENT: 'var(--color-pink-500)',
  SPORTS: 'var(--color-purple-500)',
  RURAL_DEVELOPMENT: 'var(--color-teal-500)',
};

/** One tint per block. Neighbours differ clearly in both themes. */
export const BLOCK_COLOR_VAR: Record<string, string> = {
  Mandu: 'var(--color-green-600)',
  Patratu: 'var(--color-sky-600)',
  Ramgarh: 'var(--color-amber-600)',
  Chitarpur: 'var(--color-pink-600)',
  Dulmi: 'var(--color-indigo-600)',
  Gola: 'var(--color-orange-600)',
};
