import type { SVGProps } from 'react'

/*
 * Allostat icon set. Drawn on a 24 by 24 grid with 2px padding,
 * 2px stroke, round caps and joins, no fills inside the glyph.
 * Inline icons inherit currentColor so they take Ink or Teal from the text.
 */

type IconProps = SVGProps<SVGSVGElement> & { size?: number; title?: string }

function Icon({ size = 20, title, children, ...rest }: IconProps & { children: React.ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
      focusable="false"
      {...rest}
    >
      {title ? <title>{title}</title> : null}
      {children}
    </svg>
  )
}

const make = (name: string, body: React.ReactNode) => {
  const C = (p: IconProps) => <Icon {...p}>{body}</Icon>
  C.displayName = name
  return C
}

/** Brand: a single ECG beat on a flat line. */
export const PulseIcon = make('PulseIcon', <path d="M2 12h5l2-4 3 9 2.5-7 1.5 2h6" />)

/** Resilience triangle: a baseline, a dip and a partial climb back. */
export const LedgerIcon = make(
  'LedgerIcon',
  <>
    <path d="M2 7h20" opacity={0.45} />
    <path d="M2 7h4l4 10 5-5 7 1" />
  </>,
)

/** Four arrows in a circle. */
export const LoopIcon = make(
  'LoopIcon',
  <>
    <path d="M12 3.5a8.5 8.5 0 0 1 8.5 8.5" />
    <path d="M20.5 12a8.5 8.5 0 0 1-8.5 8.5" />
    <path d="M12 20.5A8.5 8.5 0 0 1 3.5 12" />
    <path d="M3.5 12A8.5 8.5 0 0 1 12 3.5" />
    <path d="M10 1.5l2 2-2 2" />
    <path d="M22.5 10l-2 2-2-2" />
    <path d="M14 22.5l-2-2 2-2" />
    <path d="M1.5 14l2-2 2 2" />
  </>,
)

/** Three stacked bars rising. */
export const LoadIcon = make(
  'LoadIcon',
  <>
    <path d="M3 21h18" />
    <path d="M5 17v-3h4v3" />
    <path d="M10 17V9h4v8" />
    <path d="M15 17V4h4v13" />
  </>,
)

/** A curved frontier line with dots sitting under it. */
export const FrontierIcon = make(
  'FrontierIcon',
  <>
    <path d="M3 20c2-9 7-14 18-16" />
    <circle cx="9" cy="17" r="1" />
    <circle cx="13" cy="13" r="1" />
    <circle cx="16" cy="17" r="1" />
    <circle cx="19" cy="10" r="1" />
  </>,
)

/** Hospital bed, side view. */
export const BedIcon = make(
  'BedIcon',
  <>
    <path d="M3 5v15" />
    <path d="M3 16h18v4" />
    <path d="M3 12h18v4" />
    <path d="M6 12V9.5a1.5 1.5 0 0 1 3 0V12" />
  </>,
)

/** Leaf with a drop: footprint and environment. */
export const LeafIcon = make(
  'LeafIcon',
  <>
    <path d="M5 19C5 10 10 5 20 4c0 10-5 15-14 15" />
    <path d="M5 19l8-8" />
  </>,
)

/** Two sliders: Retain vs Buy. */
export const SlidersIcon = make(
  'SlidersIcon',
  <>
    <path d="M3 8h18" />
    <path d="M3 16h18" />
    <circle cx="8" cy="8" r="2.5" fill="var(--icon-knob, #FFFFFF)" />
    <circle cx="16" cy="16" r="2.5" fill="var(--icon-knob, #FFFFFF)" />
  </>,
)

/** Two figures: workforce. */
export const PeopleIcon = make(
  'PeopleIcon',
  <>
    <circle cx="9" cy="8" r="3" />
    <path d="M3 20a6 6 0 0 1 12 0" />
    <path d="M16 5.2a3 3 0 0 1 0 5.6" />
    <path d="M18 14.5a6 6 0 0 1 3 5.5" />
  </>,
)

/** Page with a folded corner: Board Brief. */
export const BriefIcon = make(
  'BriefIcon',
  <>
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
    <path d="M14 2v6h6" />
    <path d="M8 13h8" />
    <path d="M8 17h5" />
  </>,
)

/** Flask: method. */
export const FlaskIcon = make(
  'FlaskIcon',
  <>
    <path d="M9 2h6" />
    <path d="M10 2v6.5L4.5 18.5A2.3 2.3 0 0 0 6.5 22h11a2.3 2.3 0 0 0 2-3.5L14 8.5V2" />
    <path d="M7.5 15h9" />
  </>,
)

export const SearchIcon = make(
  'SearchIcon',
  <>
    <circle cx="10.5" cy="10.5" r="6.5" />
    <path d="M15.5 15.5L21 21" />
  </>,
)

export const InfoIcon = make(
  'InfoIcon',
  <>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M12 11v6" />
    <path d="M12 7.5h.01" />
  </>,
)

export const RiskIcon = make(
  'RiskIcon',
  <>
    <path d="M10.3 3.9L2.4 17.6A2 2 0 0 0 4.1 20.6h15.8a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z" />
    <path d="M12 9.5v4" />
    <path d="M12 17h.01" />
  </>,
)

export const RecoveredIcon = make(
  'RecoveredIcon',
  <>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M8 12.5l2.7 2.7L16 9.5" />
  </>,
)

export const RecoveringIcon = make(
  'RecoveringIcon',
  <>
    <path d="M3 17l6-6 4 4 8-8" />
    <path d="M15 7h6v6" />
  </>,
)

export const StalledIcon = make(
  'StalledIcon',
  <>
    <path d="M9 5v14" />
    <path d="M15 5v14" />
  </>,
)

export const WorseIcon = make(
  'WorseIcon',
  <>
    <path d="M3 7l6 6 4-4 8 8" />
    <path d="M15 17h6v-6" />
  </>,
)

export const DownloadIcon = make(
  'DownloadIcon',
  <>
    <path d="M12 3v12" />
    <path d="M7 10l5 5 5-5" />
    <path d="M4 17v2.5A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5V17" />
  </>,
)

export const ExternalIcon = make(
  'ExternalIcon',
  <>
    <path d="M14 3h7v7" />
    <path d="M21 3l-9 9" />
    <path d="M19 14v5a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h5" />
  </>,
)

export const CloseIcon = make(
  'CloseIcon',
  <>
    <path d="M6 6l12 12" />
    <path d="M18 6L6 18" />
  </>,
)

export const ArrowIcon = make(
  'ArrowIcon',
  <>
    <path d="M4 12h16" />
    <path d="M14 6l6 6-6 6" />
  </>,
)

export const MenuIcon = make(
  'MenuIcon',
  <>
    <path d="M3 7h18" />
    <path d="M3 12h18" />
    <path d="M3 17h18" />
  </>,
)

/** Badge form: rounded square (22% radius), flat meaning colour, white glyph. */
export function Badge({
  children,
  tone = 'ink',
  size = 32,
}: {
  children: React.ReactNode
  tone?: 'ink' | 'teal' | 'coral' | 'amber' | 'sage' | 'plum' | 'olive' | 'slate'
  size?: number
}) {
  const bg: Record<string, string> = {
    ink: 'bg-ink-500',
    teal: 'bg-teal-500',
    coral: 'bg-coral-500',
    amber: 'bg-amber-500',
    sage: 'bg-sage-500',
    plum: 'bg-plum-500',
    olive: 'bg-olive-500',
    slate: 'bg-slate-500',
  }
  return (
    <span
      className={`${bg[tone]} inline-flex shrink-0 items-center justify-center text-white`}
      style={{ width: size, height: size, borderRadius: size * 0.22 }}
    >
      {children}
    </span>
  )
}
