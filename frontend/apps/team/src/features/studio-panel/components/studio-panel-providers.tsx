import type { ReactNode } from 'react'
import { LogHandoffContext } from '@blacksmith/common/log-snippet'
import { useHandLogsToPanel } from '../hooks/use-hand-logs-to-panel'
import type { StudioPanelDrops } from '../hooks/use-studio-panel-drops'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { StudioPanelOpenContext } from './studio-panel-open-context'
import { StudioPanelTaskTargetContext } from './studio-panel-task-target'

interface Props {
  panel: PlainChatPanel
  drops: StudioPanelDrops
  children: ReactNode
}

/** What a page beside the panel reaches it by: `useOpenStudioPanel` to bring it out, a board's ticket dropped on it, and
 *  log lines picked there, handed to its chat. */
export function StudioPanelProviders({ panel, drops, children }: Props) {
  const handLogs = useHandLogsToPanel(panel, drops)
  return (
    <StudioPanelOpenContext.Provider value={panel.open}>
      <StudioPanelTaskTargetContext.Provider value={drops.task.target}>
        <LogHandoffContext.Provider value={handLogs}>{children}</LogHandoffContext.Provider>
      </StudioPanelTaskTargetContext.Provider>
    </StudioPanelOpenContext.Provider>
  )
}
