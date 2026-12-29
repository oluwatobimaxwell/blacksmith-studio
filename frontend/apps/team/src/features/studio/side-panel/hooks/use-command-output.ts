import { useMemo } from 'react'
import { useParams } from 'react-router-dom'
import { useClipboard } from '@chakra-ui/react'
import { chatScope, useChatRunOutput, type ChatTarget } from '@/api/hooks/chat'
import { useLiveCommandOutput } from '@/api/ws-v2'
import { readableOutput } from '../utils/readable-output'
import { terminalLine } from '../utils/terminal-line'
import { type PanelSelection } from '../utils/panel-selection'
import { useScrollToLatest } from '@/shared/components/activity-log'

/** How much the server keeps of one command's output, and how much of it the
 *  socket sends while it runs. Mirrors `MAX_OUTPUT_CHARS` and `LIVE_OUTPUT_CHARS`. */
const KEPT_CHARS = 64_000
const LIVE_CHARS = 16_000

/**
 * What a command wrote, following it while it runs: the server's copy when
 * the panel opens, then the socket's as it arrives, then the server's whole
 * copy once it finishes, since the socket sends only the end.
 *
 * It runs while its run does and the socket is still sending it without
 * saying it is done, not only while it is the newest step: commands run side
 * by side, and one keeps writing after another has started.
 */
export function useCommandOutput(target: ChatTarget, selection: Extract<PanelSelection, { type: 'command' }>) {
  const { projectId = '' } = useParams<{ projectId: string }>()
  const { step } = selection
  const live = useLiveCommandOutput(projectId, chatScope(target), step.runId, step.ref)
  const isRunLive = selection.isRunLive ?? selection.isRunning
  const isFinished = !isRunLive || Boolean(live?.whole)
  const isRunning = !isFinished && (selection.isRunning || live !== null)
  const kept = useChatRunOutput(target, step.runId, step.ref, isFinished)

  const keptText = kept.data?.output
  const liveText = live?.text
  // Running, the socket's copy is the newest. Finished, the server's is the whole of it, once
  // read, unless it is shorter than the end the socket already sent: not stored yet.
  const isLiveShown = liveText !== undefined && (isRunning || !keptText || keptText.length < liveText.length)
  const raw = (isLiveShown ? liveText : keptText) ?? ''
  const text = readableOutput(raw).replace(/\n+$/, '')
  const colored = readableOutput(raw, { keepColor: true }).replace(/\n+$/, '')
  const lines = useMemo(() => (colored ? colored.split('\n').map(terminalLine) : []), [colored])
  const clipboard = useClipboard(text)
  return {
    lines,
    copy: clipboard.onCopy,
    hasCopied: clipboard.hasCopied,
    /** Only its end is shown: all of it once it finishes, or all that was kept. */
    isCutShort: raw.length >= (isLiveShown ? LIVE_CHARS : KEPT_CHARS),
    isRunning,
    isLoading: kept.isLoading && !live,
    scrollRef: useScrollToLatest(text),
  }
}
