import { useMemo } from 'react'
import type { TaskPrFile } from '@blacksmith/api'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskOutputEvent } from './types'
import { useHeld } from './use-held'
import type { RunScope } from './utils/run-scope'

/** Enough to still hold an edit's file after the steps that followed it. */
const HISTORY = 50

type StepFileEvent = Extract<TaskOutputEvent, { action: 'file' }>

/** The file an edit step left, as the socket sent it the moment the edit landed; null before.
 *  Kept once sent, after later messages have pushed it out of the channel's history. */
export function useLiveStepFile(projectId: string, scope: RunScope, runId: string, ref: string): TaskPrFile | null {
  const { messages } = useWebsocket<TaskOutputEvent, never>(ChannelKind.Project, projectId, EventType.TaskOutput, {
    limit: HISTORY,
    where: scope,
  })
  const latest = useMemo(() => {
    if (!ref) return null
    const found = messages
      .map(({ data }) => data)
      .filter((data): data is StepFileEvent => data.action === 'file' && data.run_id === runId && data.ref === ref)
    return found.at(-1)?.change ?? null
  }, [messages, runId, ref])
  return useHeld(latest, `${runId}:${ref}`)
}
