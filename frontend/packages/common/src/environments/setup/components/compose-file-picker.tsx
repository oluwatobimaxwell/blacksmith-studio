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
  Text,
} from '@blacksmith/ui-kit'
import { CodebaseTree } from '../../../codebase-explorer'
import type { ComposeFilePickerModel } from '../hooks/use-compose-file-picker'

interface Props {
  projectId: string
  picker: ComposeFilePickerModel
  /** The branch to read it on; the default branch when unset. */
  branch?: string
}

/** The project's repository as a tree, on its default branch or the one named, to pick a Compose file from rather
 *  than type its path. */
export function ComposeFilePicker({ projectId, picker, branch }: Props) {
  return (
    <Modal isOpen={picker.isOpen} onClose={picker.close} size="lg" scrollBehavior="inside">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Pick the Compose file</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <VStack align="stretch" spacing="sm">
            <Text fontSize="13px" color="ink.muted">
              {`The project's repository, as on ${branch || 'its default branch'}. Open folders and pick the YAML file Docker Compose runs.`}
            </Text>
            <Box border="1px solid" borderColor="border.subtle" borderRadius="md" maxH="380px" overflowY="auto" py="xs">
              <CodebaseTree source={{ projectId, branch }} activePath={picker.picked} onOpenFile={picker.pick} />
            </Box>
          </VStack>
        </ModalBody>
        <ModalFooter gap="sm" justifyContent="space-between">
          <Text
            fontSize="12.5px"
            fontFamily="mono"
            color={picker.picked && !picker.canUse ? 'warning' : 'ink.muted'}
            noOfLines={1}
          >
            {picker.picked
              ? picker.canUse
                ? picker.picked
                : `${picker.picked} is not a YAML file`
              : 'Nothing picked yet'}
          </Text>
          <Box display="flex" gap="sm" flexShrink={0}>
            <Button variant="subtle" size="sm" onClick={picker.close}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={picker.use} isDisabled={!picker.canUse}>
              Use this file
            </Button>
          </Box>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
