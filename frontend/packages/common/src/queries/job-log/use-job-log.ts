import { useCallback, useEffect, useRef, useState } from 'react'
import { projectsJobLogRetrieveOptions, useApiQuery } from '@blacksmith/api'
import { Stream, useSubscription, type RealtimeEvent } from '../../realtime-v1'

interface Options {
  projectId: string | undefined
  /** The job to watch — `scaffold`, and whatever comes next. */
  kind: string
  enabled?: boolean
}

interface LogMessage {
  type?: string
  project_id?: string
  kind?: string
  line?: string
  state?: string
  reason?: string
}

/** `running` until the job says otherwise. */
type JobState = 'running' | 'done' | 'failed'

/**
 * A long job's console output, live.
 *
 * Read once on mount, then appended to as lines arrive. Unlike every
 * other realtime hook here it applies the payload instead of
 * refetching: there is no cache to go stale and nothing to re-read,
 * and asking the server for five hundred lines to learn one would be
 * absurd. A dropped line costs a gap in a console nobody reads twice.
 *
 * The read is what makes a mid-run refresh work — the socket has no
 * replay, so a tab that opens two minutes in would otherwise show an
 * empty box while the job carries on without it.
 */
export function useJobLog({ projectId, kind, enabled = true }: Options) {
  const [lines, setLines] = useState<string[]>([])
  const [state, setState] = useState<JobState>('running')
  const [reason, setReason] = useState('')
  // What the initial read returned, so a line that arrives while it is
  // still in flight is not thrown away by it landing.
  const seeded = useRef(false)

  const query = useApiQuery({
    ...projectsJobLogRetrieveOptions({
      path: { id: projectId ?? '' },
      query: { kind },
    }),
    enabled: enabled && !!projectId,
  })

  const snapshot = query.data
  useEffect(() => {
    if (!snapshot || seeded.current) return
    seeded.current = true
    setLines((current) => [...snapshot.lines, ...current])
    if (snapshot.state !== 'running') {
      setState(snapshot.state as JobState)
      setReason(snapshot.reason)
    }
  }, [snapshot])

  const onEvent = useCallback(
    (event: RealtimeEvent) => {
      const message = event as LogMessage
      if (message.type !== 'job.log') return
      if (message.kind !== kind) return
      if (projectId && message.project_id !== projectId) return

      if (message.line) setLines((current) => [...current, message.line!])
      if (message.state === 'running') {
        // A retry. The failed attempt's output above a running one
        // would be a lie about what is happening.
        setLines([])
        setState('running')
        setReason('')
        return
      }
      if (message.state) {
        setState(message.state as JobState)
        setReason(message.reason ?? '')
      }
    },
    [kind, projectId],
  )

  useSubscription(Stream.Project, projectId, onEvent)

  return { lines, state, reason, isLoading: query.isPending }
}
