import { Box } from '@chakra-ui/react'
import { DocumentSaveStatus } from '@blacksmith/common/document-editor'

interface Props {
  isDirty: boolean
  isSaving: boolean
  /** Saved a moment ago: said, then faded out. */
  justSaved?: boolean
}

/** Where the draft stands, beside the file's name, as a document's save state is said: nothing while it matches the
 *  file, unsaved and saving while they last, and saved for a moment, fading. */
export function FileEditStatus({ isDirty, isSaving, justSaved = false }: Props) {
  const shown = isSaving || isDirty || justSaved
  return (
    <Box opacity={shown ? 1 : 0} transition={shown ? 'none' : 'opacity 0.6s ease-out'} aria-hidden={!shown}>
      <DocumentSaveStatus state={isSaving ? 'saving' : isDirty ? 'unsaved' : 'saved'} />
    </Box>
  )
}
