import { createElement } from 'react'
import { Code2, MonitorSmartphone } from 'lucide-react'
import type { ViewTab } from '@/shared/components/view-tabs'

/** What a review is on: the code, by comments on its lines, or how it looks, by notes on the preview. */
export type ReviewKind = 'code' | 'design'

export const REVIEW_KINDS: ViewTab<ReviewKind>[] = [
  { value: 'code', label: 'Code', icon: createElement(Code2, { size: 14, 'aria-hidden': true }) },
  { value: 'design', label: 'Design', icon: createElement(MonitorSmartphone, { size: 14, 'aria-hidden': true }) },
]
