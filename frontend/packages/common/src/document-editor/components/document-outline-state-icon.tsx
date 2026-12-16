import { Circle, CircleAlert, CircleCheck } from 'lucide-react'
import type { DocumentOutlineItem } from '../types'

/** Whether a section is written, needs fixing, or is still to write. */
export function DocumentOutlineStateIcon({ item }: { item: DocumentOutlineItem }) {
  if (item.hasError) return <CircleAlert size={13} aria-label="Needs fixing" />
  if (item.isComplete) return <CircleCheck size={13} aria-label="Written" />
  return <Circle size={13} aria-label="Not written yet" />
}
