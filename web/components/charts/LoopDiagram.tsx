'use client'
import { motion, useReducedMotion } from 'framer-motion'
import { cn } from '@/lib/cn'

export type LoopEdge = 'queue_burnout' | 'burnout_vacancy' | 'vacancy_capacity' | 'capacity_queue'
export type LoopNode = 'queue' | 'burnout' | 'vacancy' | 'capacity'

const NODES: Record<LoopNode, { x: number; y: number; title: string; sub: string; fill: string }> = {
  queue: { x: 320, y: 52, title: 'Queue grows', sub: 'elective waits and ED delays', fill: '#0E3B43' },
  burnout: { x: 540, y: 200, title: 'Staff burn out', sub: 'burnout index rises', fill: '#A3412C' },
  vacancy: { x: 320, y: 348, title: 'Posts go empty', sub: 'vacancy rate climbs', fill: '#976219' },
  capacity: { x: 100, y: 200, title: 'Capacity shrinks', sub: 'fewer patients seen', fill: '#1F6F78' },
}
const W = 188, H = 64

// Curved arrows between box edges, drawn clockwise.
const EDGES: Record<LoopEdge, { d: string; lx: number; ly: number; anchor: 'start' | 'end' | 'middle' }> = {
  queue_burnout: { d: 'M 418 66 Q 520 86 536 160', lx: 556, ly: 96, anchor: 'start' },
  burnout_vacancy: { d: 'M 536 240 Q 520 318 420 336', lx: 556, ly: 312, anchor: 'start' },
  vacancy_capacity: { d: 'M 222 336 Q 120 318 104 240', lx: 84, ly: 312, anchor: 'end' },
  capacity_queue: { d: 'M 104 160 Q 120 86 222 66', lx: 84, ly: 96, anchor: 'end' },
}

export function LoopDiagram({
  labels, selected, onSelect, compact = false,
}: { labels: Record<LoopEdge, string>; selected?: LoopEdge | LoopNode | null; onSelect?: (k: LoopEdge | LoopNode) => void; compact?: boolean }) {
  const interactive = !!onSelect
  const reduce = useReducedMotion()
  const act = (k: LoopEdge | LoopNode) => interactive ? {
    role: 'button', tabIndex: 0, onClick: () => onSelect!(k),
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect!(k) } },
    className: 'cursor-pointer outline-none [&:focus-visible_.ring]:opacity-100',
  } : {}

  return (
    <svg viewBox="-130 0 900 400" className="h-auto w-full" role={interactive ? 'group' : 'img'} aria-label="The Loop: queue grows, staff burn out, posts go empty, capacity shrinks, and the queue grows again">
      <defs>
        <marker id="loop-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0,0 L10,5 L0,10 z" fill="#D9573B" />
        </marker>
      </defs>
      {(Object.keys(EDGES) as LoopEdge[]).map((k) => {
        const e = EDGES[k]
        const on = selected === k
        return (
          <g key={k} {...act(k)} aria-label={interactive ? `Evidence for this link: ${labels[k]}` : undefined}>
            <path d={e.d} fill="none" stroke="transparent" strokeWidth={22} />
            <path d={e.d} fill="none" stroke="#D9573B" strokeWidth={on ? 4 : 2.5} markerEnd="url(#loop-arrow)" />
            {/* Pulses travelling along each arrow show which way the loop turns. */}
            {/* Same markup on server and client; only whether it moves depends on the reader's setting. */}
            <motion.path d={e.d} fill="none" stroke="#FFFFFF" strokeOpacity={0.85} strokeWidth={on ? 2 : 1.5} strokeLinecap="round" strokeDasharray="2 22"
              initial={{ strokeDashoffset: 0 }} animate={reduce ? { strokeDashoffset: 0 } : { strokeDashoffset: -48 }} transition={reduce ? { duration: 0 } : { duration: 1.6, ease: 'linear', repeat: Infinity }} />
            <text x={e.lx} y={e.ly} textAnchor={e.anchor} className={cn('font-mono', compact ? 'text-[13px]' : 'text-[12px]')} fill={on ? '#A3412C' : '#0E3B43'} fontWeight={on ? 600 : 500}>
              {labels[k]}
            </text>
            <rect className="ring opacity-0" x={e.lx - (e.anchor === 'end' ? 120 : 6)} y={e.ly - 16} width={126} height={22} rx={6} fill="none" stroke="#8BB4B9" strokeWidth={3} />
          </g>
        )
      })}
      {(Object.keys(NODES) as LoopNode[]).map((k) => {
        const n = NODES[k]
        const on = selected === k
        return (
          <g key={k} {...act(k)} aria-label={interactive ? `${n.title}: ${n.sub}` : undefined}>
            <rect x={n.x - W / 2} y={n.y - H / 2} width={W} height={H} rx={6} fill={n.fill} stroke={on ? '#0E3B43' : 'none'} strokeWidth={on ? 3 : 0} />
            <rect className="ring opacity-0" x={n.x - W / 2 - 4} y={n.y - H / 2 - 4} width={W + 8} height={H + 8} rx={8} fill="none" stroke="#8BB4B9" strokeWidth={3} />
            <text x={n.x} y={n.y - 4} textAnchor="middle" fill="#FFFFFF" className="font-sans text-[17px]" fontWeight={600}>{n.title}</text>
            <text x={n.x} y={n.y + 17} textAnchor="middle" fill="#FFFFFF" fillOpacity={0.85} className="font-sans text-[12.5px]">{n.sub}</text>
          </g>
        )
      })}
      <text x={320} y={194} textAnchor="middle" className="font-display text-[26px]" fontWeight={600} fill="#0E3B43">The Loop</text>
      <text x={320} y={218} textAnchor="middle" className="font-sans text-[13px]" fill="#5B6770">what kept systems from recovering</text>
    </svg>
  )
}
