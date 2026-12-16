import { ClipboardPen } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, Dialog, Flex, TextareaField, TextField } from '@blacksmith/ui-kit'
import { useAddQaCaseForm } from './hooks/use-add-qa-case-form'
import type { ChatTarget } from '@/api/hooks/chat'

interface Props {
  target: ChatTarget
  isOpen: boolean
  onClose: () => void
}

/** A test case of a person's own, written in a dialog and added to the checklist. */
export function AddQaCaseDialog({ target, isOpen, onClose }: Props) {
  const form = useAddQaCaseForm(target, onClose)
  return (
    <Dialog
      isOpen={isOpen}
      onClose={form.cancel}
      title="Add a test case"
      description="A check someone runs on the change before it is accepted."
      icon={<ClipboardPen size={18} aria-hidden />}
      size="lg"
      footer={
        <Flex gap="sm" justify="flex-end" w="full">
          <Button size="sm" variant="subtle" onClick={form.cancel}>
            Cancel
          </Button>
          <Button size="sm" variant="primary" onClick={form.save} isDisabled={!form.canSave} isLoading={form.isSaving}>
            Add test case
          </Button>
        </Flex>
      }
    >
      <VStack align="stretch" spacing="md">
        <TextField
          label="What it checks"
          value={form.draft.title}
          onChange={(event) => form.change('title', event.target.value)}
          autoFocus
        />
        <TextareaField
          label="Steps"
          helper="One a line, in the order they are done."
          value={form.draft.steps}
          onChange={(event) => form.change('steps', event.target.value)}
          rows={4}
        />
        <TextareaField
          label="What should happen"
          value={form.draft.expected}
          onChange={(event) => form.change('expected', event.target.value)}
          rows={2}
        />
      </VStack>
    </Dialog>
  )
}
