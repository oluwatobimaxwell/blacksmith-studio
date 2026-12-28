import { Button, Flex, Text, TextareaField } from '@blacksmith/ui-kit'
import type { IntentEditor } from '../../hooks/use-intent-editor'
import { BriefProse } from '../task-brief/brief-prose'
import { FoldingGroup } from '@blacksmith/common/folding-group'

interface Props {
  text: string
  editor: IntentEditor
}

/** The ticket's intent above its brief, folded open as the first thing the ticket says, with a way to write or change
 *  it while the ticket is in Plan. Shown only where `showsIntent` allows it. */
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
  if (!text) {
    return (
      <Flex align="center" justify="space-between" gap="md">
        <Text variant="muted" fontSize="13.5px">
          No intent yet.
        </Text>
        <Button size="sm" variant="subtle" onClick={editor.start}>
          Write the intent
        </Button>
      </Flex>
    )
  }
  return (
    <FoldingGroup
      label="Intent"
      isOnPage
      action={
        editor.canEdit && (
          <Button size="sm" variant="subtle" onClick={editor.start}>
            Edit
          </Button>
        )
      }
    >
      <BriefProse body={text} />
    </FoldingGroup>
  )
}
