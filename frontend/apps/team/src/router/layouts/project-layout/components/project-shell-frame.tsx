import type { ReactNode } from 'react'
import { Box, HStack } from '@chakra-ui/react'
import { TourProvider } from '@blacksmith/common/tour'
import { StudioShell } from '@/features/studio-shell'
import { SandboxesIndicator } from '@/features/studio/sandboxes'
import { StudioLayout } from '@/shared/components/studio-frame'
import { TOURS, TOUR_STORE } from '@/shared/tour'
import { WorkspaceAccountSwitcher } from '@/router/layouts/components/account-switcher'
import { ProjectBar } from './project-bar'
import { ProjectPage } from './project-page'
import { ProjectPageRows } from './sidebar-pages'
import { ProjectSidebarNotices } from './project-sidebar-notices'
import { ProjectStreams } from './project-streams'
import { useProjectRail } from '../project-rail'

interface Props {
  projectId: string
  /** Whether the page open is the studio's, which draws its own bar. */
  isStudio: boolean
  /** The page open. */
  children: ReactNode
}

/** A project in the studio's frame: the person's chats and the project's pages down the left, kept as the page
 *  beside them changes; a studio page draws its own bar, any other the project's bar over it. */
export function ProjectShellFrame({ projectId, isStudio, children }: Props) {
  const railEntries = useProjectRail(projectId)
  return (
    <TourProvider tours={TOURS} store={TOUR_STORE}>
      <StudioShell
        projectId={projectId}
        notices={<ProjectSidebarNotices projectId={projectId} />}
        pages={<ProjectPageRows entries={railEntries} />}
        foot={
          <HStack spacing="2px">
            <Box flex={1} minW={0}>
              <WorkspaceAccountSwitcher isCollapsed={false} />
            </Box>
            <SandboxesIndicator projectId={projectId} />
          </HStack>
        }
      >
        {isStudio ? (
          <>
            <ProjectStreams projectId={projectId} />
            {children}
          </>
        ) : (
          <StudioLayout
            header={<ProjectBar />}
            main={
              <ProjectPage>
                <ProjectStreams projectId={projectId} />
                {children}
              </ProjectPage>
            }
          />
        )}
      </StudioShell>
    </TourProvider>
  )
}
