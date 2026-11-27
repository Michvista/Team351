'use client'
import { BriefIcon } from '@/components/icons'
import { Button } from '@/components/ui/Button'

export function PrintButton() {
  return <Button onClick={() => window.print()}><BriefIcon size={18} />Print or save as PDF</Button>
}
