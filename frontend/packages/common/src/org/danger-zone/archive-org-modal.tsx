import { Button, Dialog, Flex, Text, TextField } from '@blacksmith/ui-kit'
import { useArchiveOrgForm } from './use-archive-org-form'

export interface ArchiveOrgModalProps {
  isOpen: boolean
  onClose: () => void
  orgId: string
  orgName: string
  /** Fires once the archive mutation lands. Usually navigates the
   *  caller somewhere the archived org isn't reachable. */
  onArchived?: () => void
}

export function ArchiveOrgModal({ isOpen, onClose, orgId, orgName, onArchived }: ArchiveOrgModalProps) {
  const { typed, setTyped, matches, isArchiving, onArchive, reset } = useArchiveOrgForm({
    orgId,
    orgName,
    onArchived: () => {
      reset()
      onClose()
      onArchived?.()
    },
  })

  const handleClose = () => {
    reset()
    onClose()
  }

  return (
    <Dialog
      isOpen={isOpen}
      onClose={handleClose}
      title="Archive this organisation?"
      footer={
        <Flex gap="sm">
          <Button variant="subtle" type="button" onClick={handleClose} isDisabled={isArchiving}>
            Cancel
          </Button>
          <Button variant="danger" type="button" isDisabled={!matches} isLoading={isArchiving} onClick={onArchive}>
            Archive
          </Button>
        </Flex>
      }
    >
      <Flex direction="column" gap="md">
        <Text>
          Archiving{' '}
          <Text as="span" fontWeight="medium">
            {orgName}
          </Text>{' '}
          hides it from your picker and revokes all manager dashboards. Members, invoices, and standup history are
          preserved for audit.
        </Text>
        <Text variant="muted" fontSize="sm">
          This action is hard to reverse — support has to flip it back manually. Stripe subscriptions stay live; cancel
          via the billing portal first if you don't want further charges.
        </Text>
        <TextField
          label={`Type "${orgName}" to confirm`}
          placeholder={orgName}
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          autoFocus
        />
      </Flex>
    </Dialog>
  )
}
