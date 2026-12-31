import { DrawerPanel, SegmentedControl, Skeleton, Text } from '@blacksmith/ui-kit'
import { VStack } from '@chakra-ui/react'
import type { SandboxScope } from '@/api/hooks/project-sandboxes'
import { useSandboxesDrawer } from '../hooks/use-sandboxes-drawer'
import { SANDBOX_SCOPES } from '../utils'
import { MachineRows } from './machine-rows'
import { StopTurnConfirm } from './stop-turn-confirm'

interface Props {
  projectId: string
  isOpen: boolean
  onClose: () => void
}

/** The sandboxes of the chat's project, of the workspace's other projects, or of all of them, from a chat waiting for
 *  a machine, as rows: what each runs and freeing one for whoever may, then those free and those this server holds
 *  back, with why said once. */
export function SandboxesDrawer({ projectId, isOpen, onClose }: Props) {
  const drawer = useSandboxesDrawer(projectId, isOpen)
  return (
    <>
      <DrawerPanel isOpen={isOpen} onClose={onClose} title="Sandboxes" subtitle={drawer.summary} size="sm">
        <VStack align="stretch" spacing="md">
          <SegmentedControl<SandboxScope>
            options={SANDBOX_SCOPES}
            value={drawer.scope}
            onChange={drawer.onScope}
            size="sm"
            isFullWidth
            ariaLabel="Whose sandboxes"
          />
          {drawer.isLoading ? (
            <Skeleton h="120px" borderRadius="md" />
          ) : (
            <VStack align="stretch" spacing="xs">
              {drawer.entries.length === 0 && (
                <Text fontSize="14px" color="ink.muted">
                  <Text as="span" color="ink">
                    {drawer.empty.title}.
                  </Text>{' '}
                  {drawer.empty.description}
                </Text>
              )}
              <MachineRows items={drawer.items} freeingId={drawer.freeingId} onFree={drawer.onFree} />
            </VStack>
          )}
          <Text fontSize="14px" color="ink.faint">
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
