import { BriefIcon, PulseIcon, FlaskIcon, FrontierIcon, LedgerIcon, LoadIcon, LoopIcon, BedIcon, SlidersIcon } from '@/components/icons'

export const NAV = [
  { href: '/ledger/', label: 'Ledger', long: 'Shock Ledger', Icon: LedgerIcon },
  { href: '/loop/', label: 'Loop', long: 'The Loop', Icon: LoopIcon },
  { href: '/simulate/', label: 'Retain vs Buy', long: 'Retain vs Buy', Icon: SlidersIcon },
  { href: '/load/', label: 'Load', long: 'Load Index and Early Warning', Icon: LoadIcon },
  { href: '/forecast/', label: '2025 forecast', long: '2025 forecast: who to watch', Icon: PulseIcon },
  { href: '/frontier/', label: 'Frontier', long: 'Efficiency Frontier', Icon: FrontierIcon },
  { href: '/waste/', label: 'Waste', long: 'Hidden Waste', Icon: BedIcon },
  { href: '/how/', label: 'How it works', long: 'How it works: the ten modules', Icon: FlaskIcon },
  { href: '/glossary/', label: 'Glossary', long: 'Glossary: key terms in plain words', Icon: BriefIcon },
] as const

export const REPO_URL = 'https://github.com/Michvista/Team351'
export const NOTEBOOK_URL = `${REPO_URL}/blob/main/notebooks/allostat_analysis.ipynb`
