import { useCallback, useState } from 'react'
import type { TaskStatusEnum } from '@blacksmith/api'

/** The stage opened beside the flow to list all its tickets: one at a time, a second click on it closing it. */
export function useStageFocus() {
  const [stage, setStage] = useState<TaskStatusEnum | null>(null)
  const toggle = useCallback((next: TaskStatusEnum) => setStage((held) => (held === next ? null : next)), [])
  const close = useCallback(() => setStage(null), [])
  return { stage, toggle, close }
}
