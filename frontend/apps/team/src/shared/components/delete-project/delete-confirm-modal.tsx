import { useEffect, useState } from 'react'
import {
  Button,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
  TextField,
} from '@blacksmith/ui-kit'

interface DeleteConfirmModalProps {
  isOpen: boolean
  isDeleting: boolean
  projectName: string
  onClose: () => void
  onConfirm: () => void | Promise<void>
}

export function DeleteConfirmModal({ isOpen, isDeleting, projectName, onClose, onConfirm }: DeleteConfirmModalProps) {
  const [typed, setTyped] = useState('')
  const matches = typed.trim() === projectName

  // Reset the typed value whenever the modal closes so a future open
  // doesn't pre-validate from a previous attempt.
  useEffect(() => {
    if (!isOpen) setTyped('')
  }, [isOpen])

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Delete {projectName}?</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Flex direction="column" gap="md">
            <Text fontSize="13.5px" color="ink.muted" lineHeight="1.55">
              This removes the project, its sprints, tasks, conversations, and history. It can't be undone, and won't
              touch the GitHub repo.
            </Text>
            <TextField
              label={
                <>
                  Type{' '}
                  <Text as="span" fontFamily="mono" color="ink">
                    {projectName}
                  </Text>{' '}
                  to confirm
                </>
              }
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={projectName}
              autoComplete="off"
              spellCheck={false}
              autoFocus
              isDisabled={isDeleting}
            />
          </Flex>
        </ModalBody>
        <ModalFooter justifyContent="flex-end">
          <Button variant="subtle" onClick={onClose} isDisabled={isDeleting}>
            Cancel
          </Button>
          <Button variant="danger" onClick={onConfirm} isLoading={isDeleting} isDisabled={!matches}>
            Delete project
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
