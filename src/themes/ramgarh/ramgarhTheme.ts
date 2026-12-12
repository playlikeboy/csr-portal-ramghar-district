import {defineTheme} from '@astryxdesign/core/theme';
import {neutralTheme} from '@astryxdesign/theme-neutral';

/**
 * Ramgarh Junction.
 *
 * The district portal as a working railway junction: deep junction green enamel,
 * bone paper, one signal amber, hairline rules and timetable numerals. Cool,
 * calm and exact — not a government template.
 */
export const ramgarhTheme = defineTheme({
  name: 'ramgarh',
  extends: neutralTheme,
  radius: {base: 2, multiplier: 1},
  typography: {
    scale: {base: 16, ratio: 1.2},
    body: {family: 'var(--font-sans)', fallbacks: '"Noto Sans Devanagari", -apple-system, "Segoe UI", Roboto, sans-serif'},
    heading: {
      family: 'var(--font-heading)',
      fallbacks: 'var(--font-sans), "Noto Sans Devanagari", -apple-system, "Segoe UI", sans-serif',
      weight: 'semibold',
      weights: {1: 'bold', 2: 'semibold'},
    },
    code: {family: 'var(--font-mono)', fallbacks: '"SFMono-Regular", Consolas, monospace'},
  },
  tokens: {
    /* Brand */
    '--color-accent': ['#15513d', '#84c9a9'],
    '--color-accent-muted': ['#15513d14', '#84c9a92e'],
    '--color-on-accent': ['#f7f3e7', '#0b241c'],
    '--color-text-accent': ['#124a37', '#9bd9bf'],
    '--color-icon-accent': ['#15513d', '#9bd9bf'],

    /* Ground */
    '--color-background-body': ['#f2eee3', '#101512'],
    '--color-background-surface': ['#faf7ee', '#161c18'],
    '--color-background-card': ['#faf7ee', '#1a211c'],
    '--color-background-popover': ['#fffdf6', '#202823'],
    '--color-background-muted': ['#e8e2d3', '#1c241f'],
    '--color-background-inverted': ['#0e3b2c', '#f2eee3'],
    '--color-neutral': ['#e5ddcb', '#333d36'],
    '--color-overlay-hover': ['#15513d0d', '#f7f3e712'],
    '--color-overlay-pressed': ['#15513d1a', '#f7f3e71f'],

    /* Ink */
    '--color-text-primary': ['#17211b', '#e9e5d9'],
    '--color-text-secondary': ['#4c574f', '#afb8b0'],
    '--color-text-disabled': ['#8a928a', '#6e7870'],
    '--color-icon-primary': ['#17211b', '#e9e5d9'],
    '--color-icon-secondary': ['#4c574f', '#afb8b0'],
    '--color-icon-disabled': ['#8a928a', '#6e7870'],
    '--color-on-dark': ['#f7f3e7', '#f7f3e7'],
    '--color-on-light': ['#17211b', '#17211b'],

    /* Rules */
    '--color-border': ['#d9d1c0', '#2e3831'],
    '--color-border-emphasized': ['#bdb29c', '#46524a'],
    '--color-border-control': ['#8e8675', '#6f7b72'],
    '--color-track': ['#ddd5c4', '#3a453d'],
    '--color-skeleton': ['#ddd5c4', '#3a453d'],

    /* Signal */
    '--color-warning': ['#b26b14', '#e5a64a'],
    '--color-warning-muted': ['#b26b141f', '#e5a64a24'],
    '--color-on-warning': ['#1a1206', '#1a1206'],
    '--color-on-warning-muted': ['#6b430b', '#f0c27e'],
    '--color-border-warning': ['#b26b14', '#e5a64a'],
    '--color-text-warning': ['#6b430b', '#f0c27e'],
    '--color-icon-warning': ['#9a5c10', '#e5a64a'],

    '--color-success': ['#1e6b45', '#63c393'],
    '--color-success-muted': ['#1e6b451a', '#63c39324'],
    '--color-on-success': ['#ffffff', '#0b241c'],
    '--color-on-success-muted': ['#185437', '#a5e0c3'],
    '--color-border-success': ['#2c6a49', '#63c393'],
    '--color-text-success': ['#185437', '#a5e0c3'],
    '--color-icon-success': ['#2c6a49', '#63c393'],

    '--color-error': ['#a63a2c', '#e58b7d'],
    '--color-error-muted': ['#a63a2c1a', '#e58b7d24'],
    '--color-on-error': ['#ffffff', '#210b08'],
    '--color-on-error-muted': ['#7e2a20', '#f3b3aa'],
    '--color-border-error': ['#b05043', '#e58b7d'],
    '--color-text-error': ['#7e2a20', '#f3b3aa'],
    '--color-icon-error': ['#a63a2c', '#e58b7d'],

    '--color-info': ['#2c5f7c', '#7fb8d6'],
    '--color-info-muted': ['#2c5f7c14', '#7fb8d624'],
    '--color-on-info': ['#ffffff', '#06161f'],
    '--color-on-info-muted': ['#244a60', '#b7d9ea'],
    '--color-border-info': ['#3c6a82', '#7fb8d6'],
    '--color-text-info': ['#244a60', '#b7d9ea'],
    '--color-icon-info': ['#2c5f7c', '#7fb8d6'],

    /* Categorical hues, pulled back to the junction palette */
    '--color-background-blue': ['#2c5f7c1a', '#7fb8d624'],
    '--color-border-blue': ['#7c97a6', '#4d7d96'],
    '--color-icon-blue': ['#3c6a82', '#7fb8d6'],
    '--color-text-blue': ['#244a60', '#b7d9ea'],

    '--color-background-cyan': ['#2f7c7c1a', '#7fc9c424'],
    '--color-border-cyan': ['#78a5a2', '#4d8985'],
    '--color-icon-cyan': ['#2f7c7c', '#7fc9c4'],
    '--color-text-cyan': ['#1f5555', '#b3ddd9'],

    '--color-background-green': ['#1e6b451a', '#84c9a924'],
    '--color-border-green': ['#7fa58f', '#4d8a67'],
    '--color-icon-green': ['#2c6a49', '#84c9a9'],
    '--color-text-green': ['#185437', '#a5e0c3'],

    '--color-background-orange': ['#b26b141f', '#e5a64a24'],
    '--color-border-orange': ['#c99a63', '#9a6a2e'],
    '--color-icon-orange': ['#b26b14', '#e5a64a'],
    '--color-text-orange': ['#6b430b', '#f0c27e'],

    '--color-background-pink': ['#8c4a6b1a', '#d99ab724'],
    '--color-border-pink': ['#b68a9d', '#9a627a'],
    '--color-icon-pink': ['#8c4a6b', '#d99ab7'],
    '--color-text-pink': ['#633349', '#ecc0d3'],

    '--color-background-purple': ['#5b4a8c1a', '#a99bd624'],
    '--color-border-purple': ['#978cb0', '#76689e'],
    '--color-icon-purple': ['#5b4a8c', '#a99bd6'],
    '--color-text-purple': ['#403466', '#cfc6ee'],

    '--color-background-red': ['#a63a2c1a', '#e58b7d24'],
    '--color-border-red': ['#c08075', '#a85a4d'],
    '--color-icon-red': ['#a63a2c', '#e58b7d'],
    '--color-text-red': ['#7e2a20', '#f3b3aa'],

    '--color-background-teal': ['#15513d1a', '#84c9a924'],
    '--color-border-teal': ['#7fa598', '#4d8a76'],
    '--color-icon-teal': ['#15513d', '#84c9a9'],
    '--color-text-teal': ['#124a37', '#9bd9bf'],

    '--color-background-yellow': ['#8c6a1a1f', '#d6b25a24'],
    '--color-border-yellow': ['#b8a06a', '#8f7538'],
    '--color-icon-yellow': ['#8c6a1a', '#d6b25a'],
    '--color-text-yellow': ['#5d470f', '#e7cc8a'],

    /* Paper depth */
    '--shadow-low': '0 1px 2px rgba(23, 33, 27, 0.05), 0 10px 24px -18px rgba(23, 33, 27, 0.3)',
    '--shadow-med': '0 2px 4px rgba(23, 33, 27, 0.06), 0 18px 40px -24px rgba(23, 33, 27, 0.35)',
    '--shadow-high': '0 4px 8px rgba(23, 33, 27, 0.08), 0 32px 64px -32px rgba(23, 33, 27, 0.4)',
  },
});
