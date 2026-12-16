import { Code2, Eye } from 'lucide-react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'

/** What a page's view shows: the page running, or its HTML. */
export type PageTab = 'preview' | 'code'

export const PAGE_TABS: SegmentedControlOption<PageTab>[] = [
  { value: 'preview', label: '', icon: <Eye size={14} aria-hidden />, tooltip: 'Preview', ariaLabel: 'Preview' },
  { value: 'code', label: '', icon: <Code2 size={14} aria-hidden />, tooltip: 'Code', ariaLabel: 'Code' },
]
