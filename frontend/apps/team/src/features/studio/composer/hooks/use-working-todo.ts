import { useMemo } from 'react'
import { workingTodo } from '../../conversation/utils/working-todo'
import type { TimelineItem } from '../../conversation/utils/timeline-types'

/** The task list to keep over the composer: the working turn's, read again only when the chat's items change. */
export function useWorkingTodo(items: readonly TimelineItem[]) {
  return useMemo(() => workingTodo(items), [items])
}
