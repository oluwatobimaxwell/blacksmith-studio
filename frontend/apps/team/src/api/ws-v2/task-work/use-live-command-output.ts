import { useMemo } from 'react'
import { ChannelKind, EventType, useWebsocket } from '@blacksmith/common/realtime'
import type { TaskOutputEvent } from './types'
import { useHeld } from './use-held'
import type { RunScope } from './utils/run-scope'

/** Each message is the output as it stands, so only the newest matters. */
const HISTORY = 20

type CommandOutputEvent = Extract<TaskOutputEvent, { action: 'output' }>

/** A command's output as the socket last sent it, or null before it has sent any. Kept
 *  once sent, after the project's other output has pushed it out of the channel's history. */
export function useLiveCommandOutput(
  projectId: string,
  scope: RunScope,
  runId: string,
  ref: string,
): CommandOutputEvent | null {
  const { messages } = useWebsocket<TaskOutputEvent, never>(ChannelKind.Project, projectId, EventType.TaskOutput, {
    limit: HISTORY,
    where: scope,
  })
  const latest = useMemo(() => {
    const mine = messages
      .map(({ data }) => data)
      .filter(
        (data): data is CommandOutputEvent => data.action === 'output' && data.run_id === runId && data.ref === ref,
      )
    return mine.at(-1) ?? null
  }, [messages, runId, ref])
  return useHeld(latest, `${runId}:${ref}`)
}
