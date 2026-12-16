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
  /** The machine's copy: null until the file has been read again. */
  theirs: string | null
  editing: FileEditing
}

/** The file changed on the machine while it was being edited: both versions side by side, and one to keep. */
export function FileConflict({ path, draft, theirs, editing }: Props) {
  return (
    <Flex direction="column" h="full" minH={0} bg="surface.canvas">
      <FilePanelHeader path={path} status={<FileEditStatus isDirty isSaving={editing.isSaving} />}>
        <Button variant="ghost" size="xs" onClick={editing.takeTheirs} isDisabled={editing.isSaving}>
          Use the machine's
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
          This file changed on the machine while you were editing it. Choose which version to keep.
        </Alert>
      </Box>
      <SimpleGrid columns={2} px="md" pt="sm" pb="xs" flexShrink={0}>
        <Text variant="eyebrow">On the machine</Text>
        <Text variant="eyebrow">Yours</Text>
      </SimpleGrid>
      {theirs === null ? (
        <Center flex={1}>
          <Spinner size="sm" />
        </Center>
      ) : (
        <SourceDiff path={path} original={theirs} modified={draft.text} language={languageForPath(path)} />
      )}
    </Flex>
  )
}
