import { DocumentNotice, documentNotice } from '@blacksmith/common/document-editor'
import type { TaskEditor } from '../hooks/use-task-editor'

/** A refused save, in the server's words, or a line about the page itself. */
export function TaskDocumentNotice({ editor }: { editor: TaskEditor }) {
  const notice = documentNotice({
    errorMessage: editor.saving.errorMessage,
    hasWritten: editor.assisted.writing.hasWritten,
    editable: editor.editable,
    readOnlyText: 'Only people who manage this project can change its tasks.',
    writtenText: `The agent wrote in the task. Read it through, then ${editor.isNew ? 'add' : 'save'} it.`,
  })
  return notice && <DocumentNotice tone={notice.tone}>{notice.text}</DocumentNotice>
}
