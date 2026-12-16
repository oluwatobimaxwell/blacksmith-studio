import { Navigate, useParams } from 'react-router-dom'
import { useSprintStudio } from '@/api/hooks/sprint-studio'
import { DocumentLoading } from '@blacksmith/common/document-editor'
import { SprintDocument } from './components'

/** The sprint in the URL as one document, once it has loaded. */
export default function SprintStudioPage() {
  const { sprintId = '' } = useParams<{ sprintId: string }>()
  const studio = useSprintStudio(sprintId)
  if (!sprintId) return <Navigate to="../" replace />
  if (!studio.data)
    return (
      <DocumentLoading
        errorMessage={studio.errorMessage}
        failedText="This sprint could not be opened. It may have been discarded."
      />
    )
  return <SprintDocument studio={studio.data} />
}
