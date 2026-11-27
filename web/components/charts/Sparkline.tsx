/** Word sized line (Tufte). Server rendered SVG: the baseline as a teal rule, the series in ink, the 2024 end point marked. */
export function Sparkline({ series, baseline, worseUp, width = 120, height = 28, label }: { series: number[]; baseline: number; worseUp: boolean; width?: number; height?: number; label: string }) {
  const vals = series.concat(baseline)
  const lo = Math.min(...vals), hi = Math.max(...vals)
  const x = (i: number) => (i / (series.length - 1)) * (width - 4) + 2
  const y = (v: number) => height - 3 - ((v - lo) / (hi - lo || 1)) * (height - 6)
  const d = series.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('')
  const last = series[series.length - 1]
  const bad = worseUp ? last > baseline : last < baseline
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={label}>
      <line x1={2} x2={width - 2} y1={y(baseline)} y2={y(baseline)} stroke="#8BB4B9" strokeWidth={1} />
      <path d={d} fill="none" stroke="#0E3B43" strokeWidth={1.5} strokeLinejoin="round" />
      <circle cx={x(series.length - 1)} cy={y(last)} r={2.5} fill={bad ? '#D9573B' : '#3A8F6B'} />
    </svg>
  )
}
