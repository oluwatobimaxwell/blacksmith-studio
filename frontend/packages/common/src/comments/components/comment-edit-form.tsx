import { Button, Flex, Text, Textarea } from '@blacksmith/ui-kit'

interface CommentEditFormProps {
  draft: string
  setDraft: (next: string) => void
  onCancel: () => void
  onSubmit: () => void
  isSaving: boolean
  error: string
}

export function CommentEditForm({ draft, setDraft, onCancel, onSubmit, isSaving, error }: CommentEditFormProps) {
  return (
    <Flex direction="column" gap="xs">
      <Textarea
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        autoFocus
        minH="72px"
        fontSize="14px"
        variant="unstyled"
        p="0"
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
            e.preventDefault()
            onSubmit()
          }
          if (e.key === 'Escape') {
            e.preventDefault()
            onCancel()
          }
        }}
      />
      {error && (
        <Text as="span" fontSize="11.5px" color="danger">
          {error}
        </Text>
      )}
      <Flex justify="flex-end" gap="xs">
        <Button variant="subtle" size="sm" onClick={onCancel} isDisabled={isSaving}>
          Cancel
        </Button>
        <Button variant="primary" size="sm" onClick={onSubmit} isLoading={isSaving}>
          Save
        </Button>
      </Flex>
    </Flex>
  )
}
