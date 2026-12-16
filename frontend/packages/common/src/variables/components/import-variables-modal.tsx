import pluralize from 'pluralize'
import { VStack } from '@chakra-ui/react'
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
  SegmentedControl,
  SwitchField,
  Text,
  TextareaField,
} from '@blacksmith/ui-kit'
import type { VariableImportModel } from '../hooks/use-variable-import'

interface Props {
  importer: VariableImportModel
  isOpen: boolean
  onClose: () => void
}

/** Paste a `.env` file; existing names are updated, the rest added. */
export function ImportVariablesModal({ importer, isOpen, onClose }: Props) {
  const close = () => {
    importer.reset()
    onClose()
  }
  const result = importer.result

  return (
    <Modal isOpen={isOpen} onClose={close} size="xl">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Import a .env file</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          {result ? (
            <VStack align="stretch" spacing="md">
              <Alert intent="success" title="Imported">
                {`${pluralize('variable', result.created, true)} added, ${pluralize('variable', result.updated, true)} updated. They apply on the next deploy.`}
              </Alert>
              {result.skipped.length > 0 && (
                <Alert intent="warning" title={`${pluralize('line', result.skipped.length, true)} left out`}>
                  <VStack align="flex-start" spacing="2px">
                    {result.skipped.map((line) => (
                      <Text key={line} fontSize="12.5px" fontFamily="mono">
                        {line}
                      </Text>
                    ))}
                  </VStack>
                </Alert>
              )}
            </VStack>
          ) : (
            <VStack align="stretch" spacing="md">
              {importer.error && <Alert intent="warning">{importer.error}</Alert>}
              {importer.hasScopeChoice && (
                <SegmentedControl
                  options={[...importer.scopes]}
                  value={importer.scope.value}
                  onChange={importer.setScope}
                  size="sm"
                  ariaLabel="Where they apply"
                />
              )}
              <TextareaField
                label="Contents"
                helper="One KEY=value per line. Comments and blank lines are skipped. Names that exist are updated."
                placeholder={'STRIPE_SECRET_KEY=sk_test_...\nSENTRY_DSN=https://...'}
                fontFamily="mono"
                fontSize="12.5px"
                rows={10}
                spellCheck={false}
                {...importer.register('text')}
              />
              {importer.scope.canBeSecret && (
                <SwitchField
                  label="Sensitive"
                  helper="Encrypt them all and never show them again."
                  isChecked={importer.isSecret}
                  onChange={(event) => importer.setSecret(event.target.checked)}
                />
              )}
            </VStack>
          )}
        </ModalBody>
        <ModalFooter gap="sm">
          {result ? (
            <Button variant="primary" size="sm" onClick={close}>
              Done
            </Button>
          ) : (
            <>
              <Button variant="subtle" size="sm" onClick={close}>
                Cancel
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={importer.submit}
                isLoading={importer.isImporting}
                isDisabled={!importer.text.trim()}
              >
                Import
              </Button>
            </>
          )}
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
