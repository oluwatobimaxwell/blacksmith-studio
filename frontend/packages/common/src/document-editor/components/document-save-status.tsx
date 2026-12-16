import { Box } from '@chakra-ui/react'
import { Flex, Text, Tooltip } from '@blacksmith/ui-kit'
import type { DocumentSaveState } from '../types'
import { saveShortcutLabel } from '../utils/save-shortcut-label'
import { saveStateColor } from '../utils/save-state-color'
import { saveStateLabel } from '../utils/save-state-label'

/** Where the document stands against what is saved, quietly, beside its name. */
export function DocumentSaveStatus({ state }: { state: DocumentSaveState }) {
  return (
    <Tooltip label={`Save with ${saveShortcutLabel()}`} isDisabled={state !== 'unsaved'} placement="bottom-start">
      <Flex align="center" gap="xs" flexShrink={0} role="status" aria-live="polite">
        <Box w="6px" h="6px" borderRadius="full" bg={saveStateColor(state)} />
        <Text fontSize="12px" color={state === 'error' ? 'danger' : 'ink.faint'} whiteSpace="nowrap">
          {saveStateLabel(state)}
        </Text>
      </Flex>
    </Tooltip>
  )
}
