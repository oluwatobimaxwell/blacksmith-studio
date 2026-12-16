import { chatScope, useChatRunOutput, type ChatTarget } from '@/api/hooks/chat'
import { useLiveCommandOutput } from '@/api/ws-v2'

interface Args {
  projectId: string
  target: ChatTarget
  runId: string
  ref: string
  isRunLive: boolean
}

/** What a tool call answered, once it has: the socket's copy as it arrives, the server's kept copy after. A call
 *  is answered all at once, so nothing is shown until then. */
export function useToolAnswer({ projectId, target, runId, ref, isRunLive }: Args) {
  const live = useLiveCommandOutput(projectId, chatScope(target), runId, ref)
  const isFinal = !isRunLive || Boolean(live?.whole)
  // The socket's whole answer needs no second copy from the server.
  const kept = useChatRunOutput(target, runId, live?.whole ? '' : ref, isFinal)
  // Kept while the run goes on too: a page opened after the call answered has no socket copy of it.
  const isFinished = isFinal || Boolean(kept.data?.output)
  const text = (isFinished ? kept.data?.output || live?.text : '') ?? ''
  return { text, isWaiting: !isFinished }
}
