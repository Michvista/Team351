'use client'
import { useReducedMotion } from 'framer-motion'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * A playhead over n steps (quarters or years). Play advances on a timer, stops at the end,
 * and restarts from the beginning if pressed again at the end. Reduced motion jumps to the end.
 */
export function useTimeline(n: number, { start = n - 1, stepMs = 420 }: { start?: number; stepMs?: number } = {}) {
  const [index, setIndex] = useState(start)
  const [playing, setPlaying] = useState(false)
  const reduce = useReducedMotion()
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)

  const stop = useCallback(() => { setPlaying(false); if (timer.current) clearInterval(timer.current); timer.current = null }, [])
  const play = useCallback(() => {
    if (reduce) { setIndex(n - 1); return }
    setIndex((i) => (i >= n - 1 ? 0 : i))
    setPlaying(true)
  }, [n, reduce])

  useEffect(() => {
    if (!playing) return
    timer.current = setInterval(() => {
      setIndex((i) => {
        if (i >= n - 1) { stop(); return i }
        return i + 1
      })
    }, stepMs)
    return () => { if (timer.current) clearInterval(timer.current) }
  }, [playing, n, stepMs, stop])

  const seek = useCallback((i: number) => { stop(); setIndex(Math.max(0, Math.min(n - 1, i))) }, [n, stop])
  return { index, playing, play, stop, seek, toggle: playing ? stop : play }
}
