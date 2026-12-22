import { VStack } from '@chakra-ui/react'
import { Button, TextareaField, TextField } from '@blacksmith/ui-kit'
import type { DetailsEdit } from '../context/artifact-details'

interface Props {
  edit: DetailsEdit
  onDone: () => void
}

/** The title and summary changed in the Details panel, saved as the artifact is. */
export function ArtifactDetailsForm({ edit, onDone }: Props) {
  return (
    <VStack align="stretch" spacing="md">
      <TextField
        label="Title"
        size="sm"
        value={edit.draft.title}
        onChange={(event) => edit.change({ title: event.target.value })}
        placeholder="What is it called?"
        autoFocus
      />
      <TextareaField
        label="Summary"
        size="sm"
        value={edit.draft.summary}
        onChange={(event) => edit.change({ summary: event.target.value })}
        placeholder="What it is for, in a line."
        rows={3}
      />
      <Button size="sm" variant="secondary" alignSelf="flex-end" onClick={onDone}>
        Done
      </Button>
    </VStack>
  )
}
