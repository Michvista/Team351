import data from './glossary.json'

/** Plain words glossary. One source for the /glossary page, the inline tooltips and the README table. */
export type GlossKey =
  | 'ed4hr' | 'elective' | 'icu' | 'baseline' | 'region' | 'bedday' | 'avoidable' | 'r' | 'within' | 'leadlag'
  | 'fixed' | 'coef' | 'p' | 'interval' | 'triangle' | 'allostatic' | 'load' | 'dea' | 'slack' | 'boosting'
  | 'persistence' | 'shap' | 'archetypes' | 'synthetic' | 'sdg12' | 'retain' | 'permutation' | 'bootstrap'
export interface GlossEntry { key: GlossKey; term: string; plain: string; page: string }

export const GLOSSARY = data as GlossEntry[]
export const GLOSS: Record<GlossKey, GlossEntry> = Object.fromEntries(GLOSSARY.map((g) => [g.key, g])) as Record<GlossKey, GlossEntry>
