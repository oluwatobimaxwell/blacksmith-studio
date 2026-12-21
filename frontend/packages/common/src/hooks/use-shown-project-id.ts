import { useContext } from 'react'
import { useParams } from 'react-router-dom'
import { ProjectScopeContext } from './project-scope-context'

/** The project open: the one the address names, else the one the frame shows; '' when there is neither. */
export function useShownProjectId(): string {
  const { projectId } = useParams<{ projectId: string }>()
  const scoped = useContext(ProjectScopeContext)
  return projectId ?? scoped ?? ''
}
