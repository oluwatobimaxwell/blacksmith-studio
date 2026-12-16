import { Modal, ModalContent, ModalOverlay } from '@blacksmith/ui-kit'
import type { SandboxMachine } from '@blacksmith/api'
import { MachineDetail } from './machine-detail'
import type { ChatTarget } from '@/api/hooks/chat'

interface Props {
  /** The machine opened, or null when none is. */
  machine: SandboxMachine | null
  onClose: () => void
  /** The ticket, when the reader may rebuild its sandbox. */
  rebuild?: ChatTarget
}

/** Everything about one machine, kept live while it is open. */
export function MachineDetailModal({ machine, onClose, rebuild }: Props) {
  return (
    <Modal isOpen={machine !== null} onClose={onClose} isCentered size="lg">
      <ModalOverlay />
      <ModalContent bg="surface.paper">
        {machine && (
          <MachineDetail machine={machine} rebuild={rebuild ? { target: rebuild, onDone: onClose } : undefined} />
        )}
      </ModalContent>
    </Modal>
  )
}
