import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { AGENT_STUDIO_TRANSITION } from '@/features/agent-worker'
import { StudioChatsSidebar, type StudioPanelState } from '@/features/studio-panel'
import { StudioNavFrame } from '@/features/studio/screen/components/layout/studio-nav-frame'
import { TransitionNavigateProvider } from '@/shared/components/transition-navigate'
import type { ChatsSidebarState } from '../hooks/use-chats-sidebar'

interface Props {
  projectId: string
  chats: StudioPanelState
  sidebar: ChatsSidebarState
  /** Another chat is being drawn in place of the one shown. */
  isSwitching: boolean
  /** The chat shown, or its skeleton while it is not known yet. */
  children: ReactNode
}

/** The codebase studio's frame: the person's chats down the left, plain or on the code, kept as the chat beside them changes, and the
 *  chat's own links and tabs going as transitions. */
export function ProjectStudioFrame({ projectId, chats, sidebar, isSwitching, children }: Props) {
  return (
    <Box sx={AGENT_STUDIO_TRANSITION}>
      <StudioNavFrame
        nav={
          <StudioChatsSidebar
            projectId={projectId}
            panel={chats}
            area={sidebar.area}
            onArea={sidebar.showArea}
            onOpened={sidebar.closeOnPhone}
            onHide={sidebar.toggle}
          />
        }
        isNavOpen={sidebar.isOpen}
        isPhone={sidebar.isPhone}
        isSwitching={isSwitching}
      >
        <TransitionNavigateProvider>{children}</TransitionNavigateProvider>
      </StudioNavFrame>
    </Box>
  )
}
