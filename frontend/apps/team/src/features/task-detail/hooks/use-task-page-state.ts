import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import { TICKET_FOCUS_PARAM } from '@/shared/ticket-link'
import { focusOf, TASK_TABS, type TaskTabKey } from '../utils/task-tab-key'

export type TaskFocus = 'description' | TaskTabKey | null

const VALID: ReadonlyArray<NonNullable<TaskFocus>> = ['description', ...TASK_TABS]

/** URL `?focus=` state for deep-linking to a section of the task
 *  page. Drives both scroll-into-view on mount and the
 *  Comments/Activity/Views/Tests tabs. */
export function useTaskPageState() {
  const [params, setParams] = useSearchParams()
  const raw = focusOf(params.get(TICKET_FOCUS_PARAM))
  const focus: TaskFocus = VALID.includes(raw as NonNullable<TaskFocus>) ? (raw as TaskFocus) : null

  const setFocus = useCallback(
    (next: TaskFocus) => {
      setParams(
        (prev) => {
          const out = new URLSearchParams(prev)
          if (next) out.set(TICKET_FOCUS_PARAM, next)
          else out.delete(TICKET_FOCUS_PARAM)
          return out
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return { focus, setFocus }
}
