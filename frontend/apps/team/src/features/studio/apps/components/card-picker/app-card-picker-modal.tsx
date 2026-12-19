import { Modal, ModalBody, ModalCloseButton, ModalContent, ModalHeader, ModalOverlay } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import { cardFromApp, type AppCardRef, type ComposerAppCard } from '../../utils/app-card'
import { AppCardPicker } from './app-card-picker'

interface Props {
  target: ChatTarget
  /** The card being picked; none while shut. */
  offered: ComposerAppCard | null
  onPicked: (card: AppCardRef) => void
  onClose: () => void
}

/** Picking one of an app's cards for the message, on the app's own screen. */
export function AppCardPickerModal({ target, offered, onPicked, onClose }: Props) {
  return (
    <Modal isOpen={offered !== null} onClose={onClose} isCentered size="xl">
      <ModalOverlay />
      {offered && (
        <ModalContent bg="surface.paper" overflow="hidden">
          <ModalHeader>{cardFromApp(offered.card.label, offered.appName)}</ModalHeader>
          <ModalCloseButton />
          <ModalBody p={0}>
            <AppCardPicker target={target} offered={offered} onPicked={onPicked} />
          </ModalBody>
        </ModalContent>
      )}
    </Modal>
  )
}
