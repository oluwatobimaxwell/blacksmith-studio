import { MoreHorizontal } from 'lucide-react'
import { Flex } from '@chakra-ui/react'
import {
  ActionMenu,
  Alert,
  ConfirmModal,
  DescriptionList,
  IconButton,
  SettingsCard,
  Text,
  useDisclosure,
} from '@blacksmith/ui-kit'
import type { CodebaseAccessStatus } from '@/api/hooks/projects'
import { snapshotFacts, snapshotMenu } from '../utils'

interface SnapshotCardProps {
  status: CodebaseAccessStatus | undefined
  isRebuilding: boolean
  onRebuild: () => void
  rebuildError: string | null
  /** False while there is no installation to clone with: rebuilding is then off. */
  isGithubReady: boolean
  /** A Code Sandbox on our servers to remove. */
  canRemove: boolean
  isRemoving: boolean
  onRemove: () => void
  removeError: string | null
}

/** The copy of the repository agents read: how it stands, rebuilding it, and removing it once confirmed. */
export function SnapshotCard({
  status,
  isRebuilding,
  onRebuild,
  rebuildError,
  isGithubReady,
  canRemove,
  isRemoving,
  onRemove,
  removeError,
}: SnapshotCardProps) {
  const confirm = useDisclosure()
  const items = snapshotMenu({
    isRebuilding,
    canRebuild: isGithubReady,
    onRebuild,
    canRemove,
    isRemoving,
    onRemove: confirm.onOpen,
  })

  return (
    <SettingsCard
      title="Code Sandbox"
      description="The copy of your repo agents read when they answer questions about it. Rebuild after large changes so it matches the code."
      action={
        <ActionMenu
          placement="bottom-end"
          trigger={
            <IconButton
              aria-label="Code Sandbox actions"
              size="xs"
              variant="ghost"
              icon={<MoreHorizontal size={16} aria-hidden />}
            />
          }
          items={items}
          listProps={{ minW: '160px' }}
        />
      }
    >
      <Flex direction="column" gap="md">
        {rebuildError && (
          <Alert intent="warning" title="Couldn't start the rebuild">
            {rebuildError}
          </Alert>
        )}
        {removeError && (
          <Alert intent="warning" title="Couldn't remove the Code Sandbox">
            {removeError}
          </Alert>
        )}
        {status?.snapshot_state === 'failed' && status.failure_reason && (
          <Alert intent="warning" title="Last build failed">
            {status.failure_reason}
          </Alert>
        )}
        <DescriptionList
          items={snapshotFacts(status).map((fact) => ({
            label: fact.label,
            value: (
              <Text fontSize="13px" color="ink" variant={fact.isMono ? 'mono' : undefined}>
                {fact.value}
              </Text>
            ),
          }))}
        />
      </Flex>
      <ConfirmModal
        isOpen={confirm.isOpen}
        onClose={confirm.onClose}
        onConfirm={() => {
          onRemove()
          confirm.onClose()
        }}
        title="Remove Code Sandbox?"
        description="This deletes the copy of your repo on our servers. Your GitHub repo is untouched, and you can rebuild at any time."
        confirmLabel="Remove"
        cancelLabel="Keep"
        intent="danger"
        isLoading={isRemoving}
      />
    </SettingsCard>
  )
}
