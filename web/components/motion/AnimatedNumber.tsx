'use client'
import { animate, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

/**
 * A figure that counts to its new value instead of jumping. Writes to the DOM directly so a
 * replay at 8 frames a second does not re-render React. Screen readers get the final value.
 */
export function AnimatedNumber({ value, format, className, duration = 0.45 }: { value: number; format: (v: number) => string; className?: string; duration?: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const from = useRef(value)
  const reduce = useReducedMotion()
  // Keep the latest formatter in a ref so an inline function does not restart the animation.
  const fmt = useRef(format)
  fmt.current = format
  useEffect(() => {
    const format = fmt.current
    const el = ref.current
    if (!el) return
    if (reduce) { el.textContent = format(value); from.current = value; return }
    const controls = animate(from.current, value, {
      duration, ease: [0.22, 1, 0.36, 1],
      onUpdate: (v) => { el.textContent = format(v); from.current = v },
    })
    return () => controls.stop()
  }, [value, duration, reduce])
  return <span ref={ref} className={className} aria-live="off">{format(value)}</span>
}
