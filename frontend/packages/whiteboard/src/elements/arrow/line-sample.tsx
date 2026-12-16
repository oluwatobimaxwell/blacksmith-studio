import type { LinePattern } from './arrow-element'
import { dashOf, LINE_WIDTHS } from './arrow-stroke'

interface Props {
  pattern?: LinePattern
  width?: number
}

/** A short line drawn as a menu icon, in a pattern and width. */
export function LineSample({ pattern = 'solid', width = LINE_WIDTHS.regular }: Props) {
  const dash = dashOf(pattern, width)?.join(' ')
  return (
    <svg width={16} height={16} viewBox="0 0 16 16" aria-hidden>
      <line
        x1={2}
        y1={8}
        x2={14}
        y2={8}
        stroke="currentColor"
        strokeWidth={width}
        strokeLinecap="round"
        strokeDasharray={dash}
      />
    </svg>
  )
}
