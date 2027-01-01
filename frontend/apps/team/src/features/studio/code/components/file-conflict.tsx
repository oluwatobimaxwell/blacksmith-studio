import { Alert, Button, Flex, SourceDiff, Spinner, Text } from '@blacksmith/ui-kit'
import { Box, Center, SimpleGrid } from '@chakra-ui/react'
import { languageForPath } from '@blacksmith/common/codebase-explorer'
import type { FileEditing } from '../hooks/use-file-editing'
import type { FileDraft } from '../utils/file-drafts'
import { FileEditStatus } from './file-edit-status'
import { FilePanelHeader } from './file-panel-header'

interface Props {
  path: string
  draft: FileDraft
  conflict: NonNullable<FileEditing['conflict']>
  editing: FileEditing
}

/** The file changed on the machine while it was being edited: both versions side by side, and one to keep. */
export function FileConflict({ path, draft, conflict, editing }: Props) {
  const { theirs } = conflict
  return (
    <Flex direction="column" h="full" minH={0} bg="surface.canvas">
      <FilePanelHeader path={path} status={<FileEditStatus isDirty isSaving={editing.isSaving} />}>
        <Button variant="ghost" size="xs" onClick={editing.takeTheirs} isDisabled={editing.isSaving || theirs === null}>
          Use the agent computer's
        </Button>
        <Button
          variant="primary"
          size="xs"
          onClick={editing.keepMine}
          isLoading={editing.isSaving}
          isDisabled={theirs === null}
        >
          Keep mine
        </Button>
      </FilePanelHeader>
      <Box px="md" pt="sm">
        <Alert intent="warning">
          This file changed on the agent computer while you were editing it. Choose which version to keep.
        </Alert>
      </Box>
      <SimpleGrid columns={2} px="md" pt="sm" pb="xs" flexShrink={0}>
        <Text variant="eyebrow">On the agent computer</Text>
        <Text variant="eyebrow">Yours</Text>
      </SimpleGrid>
      {theirs === null ? (
        <Center flex={1} flexDirection="column" gap="sm">
          <Spinner size="sm" />
          <Text variant="muted">Reading the agent computer's copy. Your changes are kept.</Text>
          <Flex gap="sm">
            <Button variant="secondary" size="xs" onClick={conflict.readAgain}>
              Read again
            </Button>
            <Button variant="subtle" size="xs" onClick={editing.backToEditing}>
              Back to editing
            </Button>
          </Flex>
        </Center>
      ) : (
        <SourceDiff path={path} original={theirs} modified={draft.text} language={languageForPath(path)} />
      )}
    </Flex>
  )
}
