import type { TaskUsage } from '@blacksmith/api'
import { Modal, ModalContent, ModalOverlay } from '@blacksmith/ui-kit'
import { UsageDetail } from './usage-detail'

interface Props {
  isOpen: boolean
  onClose: () => void
  usage: TaskUsage | null
  isLive: boolean
}

/** The session's usage, kept live while it is open. */
export function UsageModal({ isOpen, onClose, usage, isLive }: Props) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="lg" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent bg="surface.paper">
        <UsageDetail usage={usage} isLive={isLive} />
      </ModalContent>
    </Modal>
  )
}
