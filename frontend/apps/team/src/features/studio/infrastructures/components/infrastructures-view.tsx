import { Box, Flex } from '@chakra-ui/react'
import { SplitScreen, useDisclosure } from '@blacksmith/ui-kit'
import { AddEnvironmentDialog, InfrastructuresPageAt, InfrastructuresScope } from '@blacksmith/common/infrastructures'
import { LogHandoffContext, type LogHandoff } from '@blacksmith/common/log-snippet'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { InnerSidebarToggle } from '@/shared/components/studio-frame'
import { useStudioInfrastructures } from '../hooks/use-studio-infrastructures'
import { InfrastructuresPanel } from './infrastructures-panel'

interface Props {
  projectId: string
  target: StudioSubject
  /** Where log lines picked from a deploy's logs go: the chat's composer, or the chat now. */
  logHandoff?: LogHandoff | null
}

/** A chat's Infrastructures tab: an environment's pages as the Infrastructures page has them, moved between in the tab,
 *  with its sidebar in a panel beside them, as wide as it is dragged, or folded away. With no environment yet, the
 *  way to add the first. Log lines picked there go to the chat, now or with its next message. */
export function InfrastructuresView({ projectId, target, logHandoff = null }: Props) {
  const { section, sidebar } = useStudioInfrastructures(projectId, target)
  const panel = useDisclosure({ defaultIsOpen: true })
  return (
    <LogHandoffContext.Provider value={logHandoff}>
      <InfrastructuresScope section={section}>
        <SplitScreen
          isOpen={panel.isOpen && sidebar !== null}
          right={sidebar && <InfrastructuresPanel sidebar={sidebar} onFold={panel.onClose} />}
          rightWidth="280px"
          rightBg="surface.canvas"
          resizable
          minRightWidth={240}
          maxRightWidth="50%"
          minContentWidth={360}
          persistWidthKey="studio:infrastructures-panel-width"
        >
          <Flex position="relative" direction="column" flex={1} minH={0} overflowY="auto">
            {!panel.isOpen && sidebar && (
              <Box position="absolute" top="sm" right="sm" zIndex={1}>
                <InnerSidebarToggle isCollapsed onToggle={panel.onOpen} side="right" label="Show the environments" />
              </Box>
            )}
            <InfrastructuresPageAt />
          </Flex>
        </SplitScreen>
        <AddEnvironmentDialog adding={section.adding} />
      </InfrastructuresScope>
    </LogHandoffContext.Provider>
  )
}
