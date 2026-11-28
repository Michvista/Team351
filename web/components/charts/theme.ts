// Chart rules from section 9.3: palette steps only, no gradients, no 3D, no shadows, no pies.
export const C = {
  ink: '#0E3B43', slate: '#5B6770', slate200: '#CBCED1', muted: '#8A949B', line: '#D9D4CA', paper: '#F6F4EF',
  teal: '#1F6F78', teal100: '#DBE8E9', teal300: '#8BB4B9', coral: '#D9573B', coral300: '#EBA899', coral700: '#A3412C',
  amber: '#C98321', amber200: '#EED7B8', sage: '#3A8F6B', sage300: '#99C5B2', sage700: '#2C6B50', plum: '#6B4E71', olive: '#7A8B3A',
  coral900: '#6D2C1E', range: 'rgba(14,59,67,0.12)',
}

/** Income groups, always in this order (Teal, Plum, Olive, Amber). */
export const INCOME_ORDER = ['High income', 'Upper middle income', 'Lower middle income', 'Low income'] as const
// Re-stepped within the same hue families so every pair passes the dataviz validator for
// colour vision deficiency (all pairs, light surface): teal, plum, olive, amber, in that order.
export const INCOME_COLOR: Record<string, string> = {
  'High income': '#1295B4', 'Upper middle income': '#773B84', 'Lower middle income': '#707519', 'Low income': '#C58227',
}

export const STATUS_FILL: Record<string, string> = { recovered: C.sage, recovering: C.amber, stalled: C.coral, worse: C.coral900 }

export const axis = { stroke: C.line, tick: { fill: C.slate, fontSize: 12, fontFamily: 'var(--font-sans)' }, tickLine: false }
export const grid = { stroke: C.line, strokeDasharray: '0', vertical: false }
