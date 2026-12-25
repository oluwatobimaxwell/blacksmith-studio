import { Box } from '@chakra-ui/react'
import { Button, Flex, Text, TextareaField } from '@blacksmith/ui-kit'
import type { IntentEditor } from '../../hooks/use-intent-editor'
import { BriefProse } from '../task-brief/brief-prose'

interface Props {
  text: string
  editor: IntentEditor
}

/** The ticket's intent above its brief, with a way to write or change it while the ticket is in Plan. */
export function IntentSection({ text, editor }: Props) {
  if (editor.isEditing) {
    return (
      <Flex as="section" aria-label="Edit the intent" direction="column" gap="sm">
        <TextareaField
          label="Intent"
          helper="What is wanted, why, and the limits the work stays within. Saving it asks for approval again."
          value={editor.value}
          onChange={(event) => editor.setValue(event.target.value)}
          rows={5}
          autoFocus
        />
        <Flex gap="sm" justify="flex-end">
          <Button size="sm" variant="subtle" onClick={editor.cancel}>
            Cancel
          </Button>
          <Button
            size="sm"
            variant="primary"
            onClick={editor.save}
            isLoading={editor.isSaving}
            isDisabled={!editor.canSave}
          >
            Save the intent
          </Button>
        </Flex>
      </Flex>
    )
  }
  if (!text && !editor.canEdit) return null
  return (
    <Box position="relative">
      {text ? (
        <BriefProse label="Intent" body={text} />
      ) : (
        <Text variant="muted" fontSize="13.5px">
          No intent yet.
        </Text>
      )}
      {editor.canEdit && (
        <Button size="sm" variant="subtle" position="absolute" top={0} right={0} onClick={editor.start}>
          {text ? 'Edit' : 'Write the intent'}
        </Button>
      )}
    </Box>
  )
}
