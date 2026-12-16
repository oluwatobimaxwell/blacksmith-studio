import { Box, VStack } from '@chakra-ui/react'
import {
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SegmentedControl,
  SwitchField,
  Text,
  TextField,
} from '@blacksmith/ui-kit'
import type { VariableFormModel } from '../hooks/use-variable-form'
import { MASKED, NO_AUTOFILL } from '../utils/field-masking'
import { VariableValueField } from './variable-value-field'

interface Props {
  form: VariableFormModel
  isOpen: boolean
  onClose: () => void
}

export function AddVariableModal({ form, isOpen, onClose }: Props) {
  const close = () => {
    form.clear()
    onClose()
  }

  return (
    <Modal isOpen={isOpen} onClose={close} size="md">
      <ModalOverlay />
      <ModalContent
        as="form"
        onSubmit={(event) => {
          event.preventDefault()
          form.submit()
        }}
      >
        <ModalHeader>Add a variable</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack align="stretch" spacing="md">
            {form.hasScopeChoice && (
              <Box alignSelf="flex-start">
                <SegmentedControl
                  options={[...form.scopes]}
                  value={form.scope.value}
                  onChange={form.setScope}
                  size="sm"
                  ariaLabel="Where it applies"
                />
              </Box>
            )}
            <Text fontSize="12.5px" color="ink.muted">
              {form.scope.hint}
            </Text>
            <VStack align="stretch" spacing="md">
              <TextField
                label="Key"
                placeholder={form.scope.keyPlaceholder}
                fontFamily="mono"
                spellCheck={false}
                autoFocus
                {...NO_AUTOFILL}
                error={form.errors.key?.message}
                {...form.register('key', { setValueAs: (raw: string) => raw.trim().toUpperCase() })}
              />
              <VariableValueField
                label="Value"
                fontFamily="mono"
                spellCheck={false}
                {...NO_AUTOFILL}
                sx={form.scope.canBeSecret && form.isSecret ? MASKED : undefined}
                error={form.errors.value?.message}
                value={form.value}
                onChange={form.setValue}
                references={form.references}
                ownKey={form.ownKey}
              />
            </VStack>
            {form.scope.canBeSecret && (
              <SwitchField
                label="Sensitive"
                helper="Encrypted, and never shown again after you save it."
                isChecked={form.isSecret}
                onChange={(event) => form.setSecret(event.target.checked)}
              />
            )}
          </VStack>
        </ModalBody>
        <ModalFooter gap="sm">
          <Button variant="subtle" size="sm" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={form.isSaving}>
            Add
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
