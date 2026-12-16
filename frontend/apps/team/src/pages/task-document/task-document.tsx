import { Navigate, useParams } from 'react-router-dom'
import { DocumentLoading } from '@blacksmith/common/document-editor'
import { TaskDocumentEditor } from './components'
import { useOpenedTaskDocument } from './hooks/use-opened-task-document'

/** The task in the URL as one document, or a new task on the sprint in the URL, once it has loaded. */
export default function TaskDocumentPage() {
  const { sprintId = '', taskId } = useParams<{ sprintId: string; taskId?: string }>()
  const document = useOpenedTaskDocument(sprintId, taskId)
  if (!sprintId) return <Navigate to="../" replace />
  if (!document.data)
    return (
      <DocumentLoading
        errorMessage={document.errorMessage}
        failedText="This task could not be opened. It may have been deleted."
      />
    )
  return <TaskDocumentEditor key={document.data.task?.id ?? 'new'} document={document.data} />
}
