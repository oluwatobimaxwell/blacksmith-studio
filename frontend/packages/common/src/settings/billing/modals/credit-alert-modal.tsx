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
  NumberField,
  Text,
  useToast,
} from '@blacksmith/ui-kit'
import { getErrorMessage } from '@blacksmith/api'
import { useUpdateCreditAlertThreshold } from '@blacksmith/common/queries/billing'

interface CreditAlertModalProps {
  isOpen: boolean
  onClose: () => void
  orgId: string | undefined
  threshold: number
}

/**
 * Sets the low-balance alert threshold: when the wallet drops below it,
 * the backend emails the workspace owner + billing managers. 0 = off.
 */
export function CreditAlertModal({ isOpen, onClose, orgId, threshold }: CreditAlertModalProps) {
  const [value, setValue] = useState(threshold)
  const update = useUpdateCreditAlertThreshold(orgId)
  const toast = useToast()

  useEffect(() => {
    if (isOpen) setValue(threshold)
  }, [isOpen, threshold])

  const save = () => {
    update.mutate(
      { low_balance_threshold: value },
      {
        onSuccess: () => {
          toast({ title: 'Low-balance alert saved', intent: 'success' })
          onClose()
        },
        onError: (error) =>
          toast({
            title: "Couldn't save the alert",
            description: getErrorMessage(error),
            intent: 'danger',
          }),
      },
    )
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Low-balance alert</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Flex direction="column" gap="md">
            <Text fontSize="13px" color="ink.muted" lineHeight="1.55">
              We'll email the workspace owner and billing managers when the balance falls below this. Set it to 0 to
              turn the alert off.
            </Text>
            <NumberField
              label="Alert below (credits)"
              value={value}
              onChange={(_, n) => setValue(Number.isFinite(n) ? Math.max(0, n) : 0)}
              min={0}
              step={50}
              isDisabled={update.isPending}
            />
          </Flex>
        </ModalBody>
        <ModalFooter>
          <Button variant="subtle" onClick={onClose} isDisabled={update.isPending}>
            Cancel
          </Button>
          <Button variant="primary" onClick={save} isLoading={update.isPending} ml="sm">
            Save
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
