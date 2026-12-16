import { useCallback } from 'react'
import type { ToolUseRenderer } from '@blacksmith/ui-kit'
import { codeReadingStep } from '../../utils/code-reading'
import { CodeReadingLine } from '../components/code-reading-line'

/** Shows a teammate's reading of the code, step by step, on every conversation surface; any other tool call is the
 *  caller's to draw. */
export function useCodeReadingRenderer(callerRenderer?: ToolUseRenderer) {
  return useCallback<ToolUseRenderer>(
    (block, message) => {
      const step = codeReadingStep(block)
      return step ? <CodeReadingLine step={step} /> : (callerRenderer?.(block, message) ?? null)
    },
    [callerRenderer],
  )
}
