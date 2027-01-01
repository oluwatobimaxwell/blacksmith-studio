import { DrawerPanel, SegmentedControl, Skeleton, Text } from '@blacksmith/ui-kit'
import { VStack } from '@chakra-ui/react'
import type { SandboxScope } from '@/api/hooks/project-sandboxes'
import { useSandboxesDrawer } from '../hooks/use-sandboxes-drawer'
import { AGENT_COMPUTERS_ABOUT, SANDBOX_SCOPES } from '../utils'
import { ComputerDesk } from './computer-desk'
import { MachineRows } from './machine-rows'
import { StopTurnConfirm } from './stop-turn-confirm'

interface Props {
  projectId: string
  isOpen: boolean
  onClose: () => void
  /** Opened for a turn waiting for an agent computer, rather than from the sidebar. */
  isForWaitingTurn?: boolean
}

/** The sandboxes of the chat's project, of the workspace's other projects, or of all of them, from a chat waiting for
 *  a machine, as rows: what each runs and freeing one for whoever may, then those free and those this server holds
 *  back, with why said once. */
export function SandboxesDrawer({ projectId, isOpen, onClose, isForWaitingTurn = false }: Props) {
  const drawer = useSandboxesDrawer(projectId, isOpen, isForWaitingTurn)
  return (
    <>
      <DrawerPanel isOpen={isOpen} onClose={onClose} title="Agent computers" subtitle={AGENT_COMPUTERS_ABOUT} size="sm">
        <VStack align="stretch" spacing="lg">
          {drawer.desk ? (
            <ComputerDesk computers={drawer.desk.computers} headline={drawer.desk.headline} />
          ) : (
            <Skeleton h="180px" borderRadius="xl" />
          )}
          <VStack align="stretch" spacing="sm">
            <SegmentedControl<SandboxScope>
              options={SANDBOX_SCOPES}
              value={drawer.scope}
              onChange={drawer.onScope}
              size="sm"
              isFullWidth
              ariaLabel="Whose agent computers"
            />
            {drawer.isLoading ? (
              <Skeleton h="96px" borderRadius="md" />
            ) : drawer.items.length === 0 ? (
              <Text fontSize="14px" color="ink.muted" pt="xs">
                <Text as="span" color="ink">
                  {drawer.empty.title}.
                </Text>{' '}
                {drawer.empty.description}
              </Text>
            ) : (
              <MachineRows items={drawer.items} freeingId={drawer.freeingId} onFree={drawer.onFree} />
            )}
          </VStack>
          <Text fontSize="13px" color="ink.faint">
            {drawer.note}
          </Text>
        </VStack>
      </DrawerPanel>
      <StopTurnConfirm
        entry={drawer.toStop}
        isStopping={drawer.isStopping}
        onStop={drawer.onStop}
        onKeep={drawer.onKeep}
      />
    </>
  )
}
