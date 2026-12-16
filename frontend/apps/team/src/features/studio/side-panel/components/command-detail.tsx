import type { ChatTarget } from '@/api/hooks/chat'
import { timeOfDay } from '../../utils/time-of-day'
import type { PanelSelection } from '../hooks/use-side-panel'
import { useCommandOutput } from '../hooks/use-command-output'
import { CommandLog } from './command-log'

interface Props {
  target: ChatTarget
  selection: Extract<PanelSelection, { type: 'command' }>
}

/** A command the agent ran and what it wrote, followed live while it runs. Fills the panel:
 *  the output is the whole of what it is opened for. */
export function CommandDetail({ target, selection }: Props) {
  const { step } = selection
  const output = useCommandOutput(target, selection)

  return (
    <CommandLog
      command={step.target?.full ?? step.line}
      lines={output.lines}
      isCutShort={output.isCutShort}
      isRunning={output.isRunning}
      isLoading={output.isLoading}
      startedAt={step.at ? timeOfDay(step.at) : null}
      copy={output.copy}
      hasCopied={output.hasCopied}
      scrollRef={output.scrollRef}
    />
  )
}
