import { Archive } from 'lucide-react'
import { Button, SettingsCard, Text, useDisclosure } from '@blacksmith/ui-kit'
import { ArchiveOrgModal } from '@blacksmith/common'
import { archiveCopy } from '../utils/archive-copy'

interface Props {
  workspaceId: string
  name: string
  onArchived: () => void
}

/** Putting the workspace away: what it does, who may, and the typed confirmation that does it. */
export function ArchiveWorkspaceCard({ workspaceId, name, onArchived }: Props) {
  const modal = useDisclosure()
  const copy = archiveCopy(name)

  return (
    <>
      <SettingsCard
        tone="danger"
        title="Archive workspace"
        description={copy.description}
        footer={
          <>
            <Text fontSize="12.5px" color="ink.muted">
              {copy.hint}
            </Text>
            <Button variant="secondary" size="sm" leftIcon={<Archive size={13} />} onClick={modal.onOpen}>
              Archive workspace
            </Button>
          </>
        }
      />
      <ArchiveOrgModal
        isOpen={modal.isOpen}
        onClose={modal.onClose}
        orgId={workspaceId}
        orgName={name}
        onArchived={onArchived}
      />
    </>
  )
}
