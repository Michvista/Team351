import { BriefIcon, PulseIcon, FlaskIcon, FrontierIcon, LedgerIcon, LoadIcon, LoopIcon, BedIcon, SlidersIcon, LeafIcon } from '@/components/icons'

/** The main path: the story in four pages. */
export const NAV = [
  { href: '/ledger/', label: 'Ledger', long: 'Shock Ledger', Icon: LedgerIcon },
  { href: '/loop/', label: 'Loop', long: 'The Loop', Icon: LoopIcon },
  { href: '/robustness/', label: 'Is it real?', long: 'Is the finding real?', Icon: FlaskIcon },
  { href: '/simulate/', label: 'Retain vs Buy', long: 'Retain vs Buy', Icon: SlidersIcon },
] as const

/** Deeper analysis: every other module, kept and one click away. */
export const DEEPER = [
  { href: '/waste/', label: 'Hidden Waste', long: 'Hidden Waste and its cost', Icon: BedIcon },
  { href: '/load/', label: 'Load Index', long: 'Load Index and Early Warning', Icon: LoadIcon },
  { href: '/forecast/', label: '2025 forecast', long: '2025 forecast: who to watch', Icon: PulseIcon },
  { href: '/frontier/', label: 'Frontier', long: 'Efficiency Frontier', Icon: FrontierIcon },
  { href: '/how/', label: 'How it works', long: 'How it works: the ten modules', Icon: LeafIcon },
  { href: '/glossary/', label: 'Glossary', long: 'Glossary: key terms in plain words', Icon: BriefIcon },
] as const

/** The written report, served from web/public and refreshed by report/build_report.py. */
export const REPORT_URL = '/Allostat_Report.pdf'

export const REPO_URL = 'https://github.com/Michvista/Team351'
export const NOTEBOOK_URL = `${REPO_URL}/blob/main/notebooks/allostat_analysis.ipynb`
