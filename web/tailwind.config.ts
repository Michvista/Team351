import type { Config } from 'tailwindcss'

// Ward Paper theme. Every colour is a seven step ramp; pick the step by its job
// (50 backgrounds, 100 soft fills, 200 quiet lines, 300 shaded areas,
// 500 the colour itself, 700 text on tints, 900 strongest emphasis).
const ramp = (s: string[]) => ({ 50: s[0], 100: s[1], 200: s[2], 300: s[3], 500: s[4], 700: s[5], 900: s[6] })

const config: Config = {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        paper: '#F6F4EF',
        surface: '#FFFFFF',
        sunken: '#EFEDE7',
        line: '#D9D4CA',
        muted: '#8A949B',
        ink: ramp(['#ECEFF0', '#D8E0E1', '#B2C0C3', '#82999D', '#0E3B43', '#0B2C32', '#071E22']),
        teal: ramp(['#EDF3F4', '#DBE8E9', '#B7D1D4', '#8BB4B9', '#1F6F78', '#17535A', '#10383C']),
        coral: ramp(['#FCF2EF', '#F9E4E0', '#F3C9C0', '#EBA899', '#D9573B', '#A3412C', '#6D2C1E']),
        amber: ramp(['#FBF5ED', '#F6EBDB', '#EED7B8', '#E3BF8C', '#C98321', '#976219', '#654211']),
        sage: ramp(['#EFF6F3', '#DFEDE7', '#C0DBD0', '#99C5B2', '#3A8F6B', '#2C6B50', '#1D4836']),
        plum: ramp(['#F3F1F4', '#E7E3E8', '#D0C6D2', '#B2A3B5', '#6B4E71', '#503B55', '#362739']),
        olive: ramp(['#F4F6EF', '#EAECDF', '#D4DAC0', '#BAC399', '#7A8B3A', '#5C682C', '#3D461D']),
        slate: ramp(['#F2F3F4', '#E5E7E8', '#CBCED1', '#AAB0B5', '#5B6770', '#444D54', '#2E3438']),
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['48px', { lineHeight: '1.1', letterSpacing: '-0.01em', fontWeight: '600' }],
        h1: ['32px', { lineHeight: '1.2', fontWeight: '600' }],
        h2: ['24px', { lineHeight: '1.25', fontWeight: '500' }],
        h3: ['18px', { lineHeight: '1.3', fontWeight: '600' }],
        body: ['16px', { lineHeight: '1.5' }],
        small: ['14px', { lineHeight: '1.45' }],
        tip: ['13px', { lineHeight: '1.4' }],
        eyebrow: ['12px', { lineHeight: '1.2', letterSpacing: '0.08em', fontWeight: '600' }],
        kpi: ['40px', { lineHeight: '1', letterSpacing: '-0.02em', fontWeight: '500' }],
        foot: ['12px', { lineHeight: '1.3' }],
      },
      borderRadius: { card: '6px', control: '6px', tip: '4px', chip: '3px' },
      boxShadow: { card: '0 1px 2px rgba(14,59,67,.06), 0 4px 12px rgba(14,59,67,.06)' },
      maxWidth: { page: '1200px' },
      height: { bar: '64px' },
    },
  },
  plugins: [],
}
export default config
