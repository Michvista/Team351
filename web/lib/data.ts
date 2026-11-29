import 'server-only'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { cache } from 'react'
import type { DataFiles } from './types'

/**
 * Build time data access. The app is a static export, so every page reads the pipeline's JSON
 * here, once, while it is rendered to HTML. Interactive islands receive only the slice they need.
 * A missing file fails the build loudly instead of shipping an empty page.
 */
export const getData = cache(<K extends keyof DataFiles>(name: K): DataFiles[K] => {
  const file = path.join(process.cwd(), 'public', 'data', `${name}.json`)
  return JSON.parse(readFileSync(file, 'utf-8')) as DataFiles[K]
})

export const DATA_FILES: (keyof DataFiles)[] = ['summary', 'ledger', 'loop', 'load', 'early_warning', 'frontier', 'waste', 'archetypes', 'simulator', 'brief_answers', 'robustness']
