import { DocumentNotice, documentNotice } from '@blacksmith/common/document-editor'
import type { SprintDocument } from '../hooks/use-sprint-document'

/** A refused save, in the server's words, or a line about the page itself. */
export function SprintDocumentNotice({ sprint }: { sprint: SprintDocument }) {
  const notice = documentNotice({
    errorMessage: sprint.saving.errorMessage,
    hasWritten: sprint.assisted.writing.hasWritten,
    editable: sprint.editable,
    readOnlyText: 'Only people who manage this project can change its sprints.',
    writtenText: 'The agent wrote in the plan. Read it through, then save it.',
  })
  return notice && <DocumentNotice tone={notice.tone}>{notice.text}</DocumentNotice>
}
