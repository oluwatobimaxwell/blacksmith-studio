import { languageForPath } from '@blacksmith/common/codebase-explorer'
import { Button, Flex, SourceEditor } from '@blacksmith/ui-kit'
import type { FileEditing } from '../hooks/use-file-editing'
import type { FileDraft } from '../utils/file-drafts'
import { FileEditStatus } from './file-edit-status'
import { FilePanelHeader } from './file-panel-header'

interface Props {
  path: string
  draft: FileDraft
  editing: FileEditing
  markedLines?: ReadonlySet<number>
  focusLine?: number
}

/** The open file in the editor, taking the keyboard where editing started. Untouched, one quiet Done closes it; once
 *  edited, Discard and Save, which the save shortcut also does. A save keeps it open. */
export function FileEditor({ path, draft, editing, markedLines, focusLine }: Props) {
  return (
    <Flex direction="column" h="full" minH={0} bg="surface.canvas">
      <FilePanelHeader
        path={path}
        status={<FileEditStatus isDirty={editing.isDirty} isSaving={editing.isSaving} justSaved={editing.justSaved} />}
      >
        {editing.isDirty ? (
          <>
            <Button variant="ghost" size="xs" onClick={editing.cancel} isDisabled={editing.isSaving}>
              Discard
            </Button>
            <Button
              variant="primary"
              size="xs"
              onClick={editing.save}
              isLoading={editing.isSaving}
              isDisabled={Boolean(editing.needsMachine)}
            >
              Save
            </Button>
          </>
        ) : (
          <Button variant="ghost" size="xs" onClick={editing.cancel}>
            Done
          </Button>
        )}
      </FilePanelHeader>
      <SourceEditor
        path={path}
        value={draft.text}
        onChange={editing.change}
        onSave={editing.isDirty && !editing.isSaving ? editing.save : undefined}
        language={languageForPath(path)}
        markedLines={markedLines}
        focusLine={focusLine}
        startLine={draft.startLine}
      />
    </Flex>
  )
}
