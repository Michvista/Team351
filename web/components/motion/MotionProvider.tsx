'use client'
import { MotionConfig } from 'framer-motion'

/** One place sets motion policy: honour the reader's reduced motion setting everywhere. */
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user" transition={{ type: 'spring', stiffness: 220, damping: 30, mass: 0.8 }}>{children}</MotionConfig>
}
