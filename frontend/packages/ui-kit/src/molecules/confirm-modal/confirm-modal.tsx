import { useState, type ReactNode } from 'react'
import {
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  type ButtonVariant,
} from '../../atoms'

export type ConfirmModalIntent = 'primary' | 'danger'

const intentToVariant: Record<ConfirmModalIntent, ButtonVariant> = {
  primary: 'primary',
  danger: 'danger',
}

export interface ConfirmModalProps {
  isOpen: boolean
  onClose: () => void
  onConfirm: () => void | Promise<void>
  title: ReactNode
  description?: ReactNode
  confirmLabel?: ReactNode
  cancelLabel?: ReactNode
  intent?: ConfirmModalIntent
  isLoading?: boolean
  /** Holds the confirm back, e.g. until a box in the description is ticked. */
  isConfirmDisabled?: boolean
}

export function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  intent = 'primary',
  isLoading: controlledLoading,
  isConfirmDisabled = false,
}: ConfirmModalProps) {
  const [internalLoading, setInternalLoading] = useState(false)
  const isLoading = controlledLoading ?? internalLoading

  const handleConfirm = async () => {
    try {
      setInternalLoading(true)
      await onConfirm()
    } finally {
      setInternalLoading(false)
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="sm">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>{title}</ModalHeader>
        <ModalCloseButton />
        {description && <ModalBody>{description}</ModalBody>}
        <ModalFooter justifyContent="flex-end">
          <Button variant="subtle" onClick={onClose} isDisabled={isLoading}>
            {cancelLabel}
          </Button>
          <Button
            variant={intentToVariant[intent]}
            onClick={handleConfirm}
            isLoading={isLoading}
            isDisabled={isConfirmDisabled}
          >
            {confirmLabel}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
