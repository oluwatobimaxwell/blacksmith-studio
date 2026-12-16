import { VStack } from '@chakra-ui/react'
import type { PreviewVariable } from '@blacksmith/api'
import {
  Alert,
  Button,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  SwitchField,
} from '@blacksmith/ui-kit'
import type { EditVariableModel } from '../hooks/use-edit-variable'
import { canBeSecret, MASKED, NO_AUTOFILL } from '../utils/field-masking'
import { VariableValueField } from './variable-value-field'

interface Props {
  edit: EditVariableModel
  variable: PreviewVariable | null
  onClose: () => void
}

export function EditVariableModal({ edit, variable, onClose }: Props) {
  return (
    <Modal isOpen={!!variable} onClose={onClose} size="lg">
      <ModalOverlay />
      <ModalContent
        as="form"
        onSubmit={(event) => {
          event.preventDefault()
          edit.save()
        }}
      >
        <ModalHeader fontFamily="mono">{variable?.key}</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack align="stretch" spacing="md">
            {edit.error && <Alert intent="warning">{edit.error}</Alert>}
            <VariableValueField
              as="textarea"
              label="Value"
              helper={
                variable?.is_secret
                  ? 'Sensitive values are never shown. Leave this empty to keep the current one.'
                  : undefined
              }
              placeholder={variable?.is_secret ? 'Enter a new value' : undefined}
              fontFamily="mono"
              fontSize="13px"
              rows={4}
              spellCheck={false}
              {...NO_AUTOFILL}
              sx={edit.isSecret ? MASKED : undefined}
              value={edit.value}
              onChange={edit.setValue}
              references={edit.references}
              ownKey={variable?.key}
            />
            {variable && canBeSecret(variable.target) && (
              <SwitchField
                label="Sensitive"
                helper="Encrypted, and never shown again."
                isChecked={edit.isSecret}
                onChange={(event) => edit.setSecret(event.target.checked)}
              />
            )}
          </VStack>
        </ModalBody>
        <ModalFooter gap="sm">
          <Button variant="subtle" size="sm" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" size="sm" isLoading={edit.isSaving}>
            Save
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
