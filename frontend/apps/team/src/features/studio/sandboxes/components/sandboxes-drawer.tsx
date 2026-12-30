import { DrawerPanel, EmptyState, RecordList, SegmentedControl, Skeleton, Text } from '@blacksmith/ui-kit'
import { VStack } from '@chakra-ui/react'
import { Server } from 'lucide-react'
import type { SandboxScope } from '@/api/hooks/project-sandboxes'
import { useSandboxesDrawer } from '../hooks/use-sandboxes-drawer'
import { SANDBOX_SCOPES } from '../utils'
import { SandboxRow } from './sandbox-row'
import { StopTurnConfirm } from './stop-turn-confirm'

interface Props {
  projectId: string
  isOpen: boolean
  onClose: () => void
}

/** The sandboxes of the chat's project, of the workspace's other projects, or of all of them, from a chat waiting for
 *  a machine: what each runs, and freeing one for whoever may. */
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
          <Text variant="muted" fontSize="13px">
            Freeing a sandbox keeps its work for its chat or ticket, and gives its machine to the turn waiting longest.
          </Text>
          {drawer.isLoading ? (
            <Skeleton h="120px" borderRadius="md" />
          ) : drawer.entries.length === 0 ? (
            <EmptyState
              size="sm"
              icon={<Server size={18} aria-hidden />}
              title={drawer.empty.title}
              description={drawer.empty.description}
            />
          ) : (
            <RecordList
              items={drawer.entries}
              getItemKey={(entry) => entry.sandbox.id}
              renderItem={(entry) => (
                <SandboxRow entry={entry} isFreeing={drawer.freeingId === entry.sandbox.id} onFree={drawer.onFree} />
              )}
              isOnPage
            />
          )}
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
