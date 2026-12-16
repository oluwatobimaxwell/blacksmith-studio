import { Button } from '@blacksmith/ui-kit'
import type { TaskEditor } from '../hooks/use-task-editor'

/** The save: a new task is added to its sprint, a saved one has its changes saved. Nothing to
 *  save for someone who cannot change it. */
export function TaskDocumentActions({ editor }: { editor: TaskEditor }) {
  const { saving } = editor
  return (
    <>
      {editor.editable && (
        <Button variant="primary" size="xs" onClick={saving.save} isLoading={saving.isSaving}>
          {editor.isNew ? 'Add task' : 'Save changes'}
        </Button>
      )}
    </>
  )
}
