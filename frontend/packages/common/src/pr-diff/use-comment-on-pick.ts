import { useRef } from 'react'
import { SplitSide, type MultiSelectResult } from '@git-diff-view/react'

type WidgetHook = { getReadonlyState: () => { setWidget: (at: { side?: SplitSide; lineNumber?: number }) => void } }

/**
 * Lines picked down a diff's numbers open the comment under them as soon as
 * the press lets go, as they do in a file; the library alone waits for a
 * second press on the plus.
 */
export function useCommentOnPick() {
  const widget = useRef<WidgetHook | null>(null)
  return {
    onCreateUseWidgetHook: (hook: WidgetHook) => {
      widget.current = hook
    },
    onMultiSelectComplete: ({ range }: MultiSelectResult) =>
      widget.current?.getReadonlyState().setWidget({
        side: range.side === 'old' ? SplitSide.old : SplitSide.new,
        lineNumber: Math.max(range.startLineNumber, range.endLineNumber),
      }),
  }
}
