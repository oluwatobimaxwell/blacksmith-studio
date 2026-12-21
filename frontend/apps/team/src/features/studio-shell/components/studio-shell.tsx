import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { PanelHost } from '@blacksmith/ui-kit'
import { BAR_HEIGHT } from '@/shared/components/studio-frame'
import { AGENT_STUDIO_TRANSITION } from '@/features/agent-worker'
import { StudioChatsSidebar } from '@/features/studio-panel'
import { StudioNavFrame } from '@/features/studio/screen/components/layout/studio-nav-frame'
import { TransitionNavigateProvider } from '@/shared/components/transition-navigate'
import { useStudioShellState } from '../hooks/use-studio-shell-state'
import { StudioShellContext } from '../studio-shell-context'

interface Props {
  projectId: string
  /** Under the sidebar's head: what needs fixing and who is working, when there is any. */
  notices: ReactNode
  /** The project's pages, as rows under New chat. */
  pages: ReactNode
  /** At the sidebar's foot: the person and their account. */
  foot: ReactNode
  /** The page open beside the sidebar: a chat, or any other of the project's. */
  children: ReactNode
}

/** A project's frame: the person's chats and the project's pages down the left, kept as the page beside them changes,
 *  the panels the sidebar opens beside the page, and the studio's links and tabs going as transitions. */
export function StudioShell({ projectId, notices, pages, foot, children }: Props) {
  const shell = useStudioShellState(projectId)
  const { sidebar } = shell
  return (
    <StudioShellContext.Provider value={shell}>
      <Box sx={AGENT_STUDIO_TRANSITION} h="100dvh" display="flex">
        <PanelHost headerHeight={BAR_HEIGHT}>
          <StudioNavFrame
            nav={
              <StudioChatsSidebar
                projectId={projectId}
                panel={shell.chats}
                area={sidebar.area}
                onArea={sidebar.showArea}
                onOpened={sidebar.closeOnPhone}
                onHide={sidebar.toggle}
                notices={notices}
                pages={pages}
                foot={foot}
              />
            }
            isNavOpen={sidebar.isOpen}
            isPhone={sidebar.isPhone}
            isSwitching={shell.route.isSwitching}
          >
            <TransitionNavigateProvider>{children}</TransitionNavigateProvider>
          </StudioNavFrame>
        </PanelHost>
      </Box>
    </StudioShellContext.Provider>
  )
}
