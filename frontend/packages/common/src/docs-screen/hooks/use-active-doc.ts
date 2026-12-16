import type { ProjectDocument } from '@blacksmith/api'
import { useProjectDoc } from '../../queries/project-docs'
import { useAutoMarkRead } from './use-auto-mark-read'

interface UseActiveDocArgs {
  docId: string | undefined
  projectId: string | undefined
}

export interface UseActiveDocResult {
  doc: ProjectDocument | undefined
  isLoading: boolean
  errorMessage: string | null
}

/** Resolves the URL-selected doc and fires the read receipt when it
 *  lands. Keeps the page orchestrator from juggling two separate
 *  query hooks + the auto-mark side effect. */
export function useActiveDoc({ docId, projectId }: UseActiveDocArgs): UseActiveDocResult {
  const docQuery = useProjectDoc(docId, projectId)
  useAutoMarkRead({ doc: docQuery.data, projectId })
  return {
    doc: docQuery.data,
    isLoading: docQuery.isLoading,
    errorMessage: docQuery.errorMessage ?? null,
  }
}
