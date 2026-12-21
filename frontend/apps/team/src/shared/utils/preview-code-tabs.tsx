import { Code2, Eye } from 'lucide-react'
import type { SegmentedControlOption } from '@blacksmith/ui-kit'

/** What a floating bar's switch shows: the thing running, or its code. */
export type PreviewCodeTab = 'preview' | 'code'

export const PREVIEW_CODE_TABS: SegmentedControlOption<PreviewCodeTab>[] = [
  { value: 'preview', label: '', icon: <Eye size={14} aria-hidden />, tooltip: 'Preview', ariaLabel: 'Preview' },
  { value: 'code', label: '', icon: <Code2 size={14} aria-hidden />, tooltip: 'Code', ariaLabel: 'Code' },
]
