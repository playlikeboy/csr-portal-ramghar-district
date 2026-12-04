import {defineTheme} from '@astryxdesign/core/theme';
import {themePalette} from '@astryxdesign/core/palette';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * Ramgarh CSR Connect theme.
 * Neutral base, deep forest-teal accent, restrained saffron/amber for warnings and highlights.
 */
export const ramgarhTheme = defineTheme({
  name: 'ramgarh',
  extends: neutralTheme,
  palette: themePalette({
    accent: '#0e5e4f',
    neutral: '#6b6f6d',
    success: '#1a7f37',
    warning: '#b7791f',
    danger: '#c2352b',
    info: '#1f6feb',
    vibrancy: 40,
    recipe: 'astryx-oklch-v2',
  }),
  typography: {
    scale: {base: 14, ratio: 1.2},
    body: {family: 'var(--font-sans)', fallbacks: '"Noto Sans Devanagari", -apple-system, "Segoe UI", Roboto, sans-serif'},
    heading: {family: 'var(--font-heading)', fallbacks: 'var(--font-sans), -apple-system, "Segoe UI", sans-serif'},
  },
  tokens: {
    '--color-accent': ['#0e5e4f', '#3fb39a'],
    '--color-on-accent': ['#ffffff', '#04211b'],
  },
});
