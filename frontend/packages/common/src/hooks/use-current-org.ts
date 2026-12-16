import { useParams } from 'react-router-dom'
import type { Organization } from '@blacksmith/api'
import { useOrganization } from '../queries/organizations'

export interface UseCurrentOrgResult {
  /** Workspace id read from the URL — undefined when the active
   *  route has no `:workspaceId` segment. */
  workspaceId: string | undefined
  /** The `Organization` row for `workspaceId`. Undefined until the
   *  retrieve query resolves. */
  organization: Organization | undefined
  isLoading: boolean
  isError: boolean
  errorMessage: string | null
  onRefetch: () => void
}

/**
 * Bridges the URL's `:workspaceId` param to the `Organization`
 * resource. Sits alongside `useCurrentProject` — anywhere inside a
 * workspace-scoped route, `useCurrentOrg()` returns the active org
 * (cached after the first fetch) so pages don't each re-derive the
 * id + fetch pair.
 */
export function useCurrentOrg(): UseCurrentOrgResult {
  const { workspaceId } = useParams<{ workspaceId: string }>()
  const query = useOrganization(workspaceId)
  return {
    workspaceId,
    organization: query.data,
    isLoading: query.isLoading,
    isError: query.isError,
    errorMessage: query.errorMessage,
    onRefetch: query.refetch,
  }
}
