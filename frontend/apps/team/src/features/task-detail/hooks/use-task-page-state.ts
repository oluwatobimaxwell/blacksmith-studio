import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'

export type TaskFocus = 'description' | 'activity' | 'comments' | 'views' | 'tests' | null

const VALID: ReadonlyArray<NonNullable<TaskFocus>> = ['description', 'activity', 'comments', 'views', 'tests']

/** URL `?focus=` state for deep-linking to a section of the task
 *  page. Drives both scroll-into-view on mount and the
 *  Comments/Activity/Views/Tests tabs. */
export function useTaskPageState() {
  const [params, setParams] = useSearchParams()
  const raw = params.get('focus')
  const focus: TaskFocus = VALID.includes(raw as NonNullable<TaskFocus>) ? (raw as TaskFocus) : null

  const setFocus = useCallback(
    (next: TaskFocus) => {
      setParams(
        (prev) => {
          const out = new URLSearchParams(prev)
          if (next) out.set('focus', next)
          else out.delete('focus')
          return out
        },
        { replace: true },
      )
    },
    [setParams],
  )

  return { focus, setFocus }
}
