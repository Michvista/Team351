import { C } from '@/components/charts/theme'
import { num } from '@/lib/format'
import type { RobustCheck, RobustnessData } from '@/lib/types'

const font = { fontFamily: 'var(--font-sans)', fontSize: 11, fill: C.slate }
const mono = { fontFamily: 'var(--font-mono)', fontSize: 11 }

/** One small histogram: correlations from 1,000 shuffles, with the real correlation marked. */
export function NullHistogram({ c }: { c: RobustCheck }) {
  const W = 260, H = 120, pad = { l: 8, r: 8, t: 18, b: 22 }
  const { null_hist: h, null_edges: e, r } = c.permutation
  const max = Math.max(...h)
  const x = (v: number) => pad.l + ((v - e[0]) / (e[e.length - 1] - e[0])) * (W - pad.l - pad.r)
  const y = (v: number) => H - pad.b - (v / max) * (H - pad.t - pad.b)
  const tone = c.placebo ? C.slate : C.teal
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={`${c.label}: real correlation ${num(r, 2)}; ${c.permutation.as_strong} of 1,000 shuffles were as strong`}>
      {h.map((v, i) => {
        const outside = Math.abs((e[i] + e[i + 1]) / 2) >= Math.abs(r)
        return <rect key={i} x={x(e[i]) + 0.5} width={Math.max(0, x(e[i + 1]) - x(e[i]) - 1)} y={y(v)} height={H - pad.b - y(v)} fill={outside ? C.coral300 : C.slate200} />
      })}
      <line x1={pad.l} x2={W - pad.r} y1={H - pad.b} y2={H - pad.b} stroke={C.line} />
      <line x1={x(0)} x2={x(0)} y1={H - pad.b} y2={H - pad.b + 4} stroke={C.slate} />
      {[-0.8, 0, 0.8].map((t) => <text key={t} x={x(t)} y={H - 6} textAnchor="middle" {...font}>{t === 0 ? '0' : num(t, 1)}</text>)}
      <line x1={x(r)} x2={x(r)} y1={pad.t - 4} y2={H - pad.b} stroke={tone} strokeWidth={2} />
      <text x={x(r) + (r > 0.3 ? -4 : 4)} y={pad.t - 7} textAnchor={r > 0.3 ? 'end' : 'start'} {...mono} fill={tone} fontWeight={600}>real r = {num(r, 2)}</text>
    </svg>
  )
}

/** Forest plot of bootstrap 95% intervals, one row per driver. */
export function IntervalPlot({ checks }: { checks: RobustCheck[] }) {
  const W = 760, row = 44, pad = { l: 230, r: 130, t: 10, b: 30 }
  const H = pad.t + checks.length * row + pad.b
  const x = (v: number) => pad.l + ((v + 1) / 2) * (W - pad.l - pad.r)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[620px] max-w-[760px]" role="img" aria-label="Bootstrap 95% intervals for the four recovery correlations">
      {[-1, -0.5, 0, 0.5, 1].map((t) => (
        <g key={t}>
          <line x1={x(t)} x2={x(t)} y1={pad.t} y2={H - pad.b} stroke={t === 0 ? C.slate : C.line} strokeDasharray={t === 0 ? '0' : '2 3'} />
          <text x={x(t)} y={H - 10} textAnchor="middle" {...font}>{t === 0 ? '0' : num(t, 1)}</text>
        </g>
      ))}
      {checks.map((c, i) => {
        const cy = pad.t + i * row + row / 2
        const tone = c.placebo ? C.slate : C.teal
        return (
          <g key={c.key}>
            <text x={0} y={cy - 3} {...font} fill={C.ink} fontSize={12}>{c.label}</text>
            <text x={0} y={cy + 12} {...font}>{c.placebo ? 'placebo' : 'staff measure'}</text>
            <line x1={x(c.bootstrap.lo)} x2={x(c.bootstrap.hi)} y1={cy} y2={cy} stroke={tone} strokeWidth={3} strokeLinecap="round" opacity={0.45} />
            <circle cx={x(c.permutation.r)} cy={cy} r={5} fill={tone} />
            <text x={W} y={cy + 4} textAnchor="end" {...mono} fill={C.slate}>{num(c.bootstrap.lo, 2)} to {num(c.bootstrap.hi, 2)}</text>
          </g>
        )
      })}
    </svg>
  )
}

/** The 32 leave one out correlations on one axis, with the full sample value marked. */
export function LeaveOneOut({ l, full }: { l: RobustnessData['leave_one_out']; full: number }) {
  const W = 640, H = 96, pad = { l: 12, r: 12 }
  const x = (v: number) => pad.l + (v / 0.7) * (W - pad.l - pad.r)
  const sorted = [...l.rows].sort((a, b) => a.r - b.r)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full min-w-[480px] max-w-[760px]" role="img" aria-label={`Vacancy correlation with one country left out: from ${num(l.min, 2)} without ${l.min_without} to ${num(l.max, 2)} without ${l.max_without}`}>
      <line x1={pad.l} x2={W - pad.r} y1={52} y2={52} stroke={C.line} />
      {[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7].map((t) => <text key={t} x={x(t)} y={88} textAnchor="middle" {...font}>{t === 0 ? '0' : num(t, 1)}</text>)}
      <line x1={x(full)} x2={x(full)} y1={20} y2={64} stroke={C.ink} strokeWidth={1.5} />
      <text x={x(full)} y={14} textAnchor="middle" {...mono} fill={C.ink}>all 32: {num(full, 2)}</text>
      {sorted.map((p) => {
        const end = p.r === l.min || p.r === l.max
        return <circle key={p.iso3} cx={x(p.r)} cy={52} r={end ? 5 : 4} fill={end ? C.coral : C.teal} fillOpacity={end ? 1 : 0.55}><title>{`Without ${p.name}: ${num(p.r, 2)}`}</title></circle>
      })}
      <text x={x(l.min)} y={74} textAnchor="middle" {...font} fill={C.coral700}>without {l.min_without === 'United Kingdom' ? 'the UK' : l.min_without}</text>
      <text x={x(l.max)} y={74} textAnchor="middle" {...font} fill={C.coral700}>without {l.max_without}</text>
    </svg>
  )
}
