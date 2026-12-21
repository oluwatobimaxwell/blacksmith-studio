import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { HostedPanel } from '@blacksmith/ui-kit'
import { useStudioPanelDrops } from '../hooks/use-studio-panel-drops'
import type { PlainChatPanel } from '../hooks/use-plain-chat-panel'
import { PANEL_WIDTH, PANEL_WIDTH_KEY } from '../utils/panel-keys'
import { StudioPanelContent } from './studio-panel-content'
import { StudioPanelHeader } from './studio-panel-header'
import { StudioPanelProviders } from './studio-panel-providers'

interface Props {
  projectId: string
  panel: PlainChatPanel
  /** The page beside the agent. */
  children: ReactNode
}

/** A page with the agent's plain chat in the right-hand panel while it is open. A ticket dropped on it (from a list,
 *  or a board through `StudioPanelProviders`) is confirmed over the chat, then worked in a new studio chat; threats
 *  and docs dropped on the open chat wait above its box. */
export function StudioPanelFrame({ projectId, panel, children }: Props) {
  const drops = useStudioPanelDrops(projectId, panel)
  return (
    <StudioPanelProviders panel={panel} drops={drops}>
      <Box position="relative" h="full" minH={0}>
        <Box h="full" minH={0} overflowY="auto">
          {children}
        </Box>
      </Box>
      <HostedPanel
        isOpen={panel.isOpen}
        header={<StudioPanelHeader panel={panel} />}
        onClose={panel.close}
        width={PANEL_WIDTH}
        persistWidthKey={PANEL_WIDTH_KEY}
      >
        <StudioPanelContent projectId={projectId} panel={panel} drops={drops} />
      </HostedPanel>
    </StudioPanelProviders>
  )
}
